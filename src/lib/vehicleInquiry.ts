import { z } from "zod";
import type { TablesInsert } from "@/integrations/supabase/types";

export type InquiryMode = "inquiry" | "trade-in";

const text = (max: number, label: string) =>
  z.string().trim().max(max, { message: `${label}: nejvýše ${max} znaků` });

const required = (max: number, label: string) =>
  text(max, label).min(1, { message: `${label}: vyplňte prosím` });

const contact = {
  name: required(100, "Jméno"),
  email: required(255, "E-mail").email({ message: "E-mail: zadejte platnou adresu" }),
  phone: required(30, "Telefon").regex(/^[0-9+()\s-]{6,}$/, {
    message: "Telefon: zadejte platné číslo",
  }),
  message: text(1000, "Zpráva"),
};

export const inquirySchema = z.object({
  ...contact,
  preferredTime: text(120, "Termín prohlídky"),
});

const nextYear = () => new Date().getFullYear() + 1;

/** A whole number typed into a form field; an empty field is an error, never 0. */
const requiredNumber = (label: string, range: z.ZodNumber) =>
  z
    .string()
    .trim()
    .min(1, { message: `${label}: vyplňte prosím` })
    .regex(/^-?\d[\d\s]*$/, { message: `${label}: zadejte celé číslo` })
    .transform((v) => Number(v.replace(/\s/g, "")))
    .pipe(range);

export const tradeInSchema = z.object({
  ...contact,
  ownModel: required(120, "Značka a model"),
  ownYear: requiredNumber(
    "Rok výroby",
    z.number().min(1950, { message: "Rok výroby: od roku 1950" }),
  ).refine((y) => y <= nextYear(), { message: "Rok výroby: nemůže být v budoucnosti" }),
  ownMileage: requiredNumber(
    "Nájezd",
    z
      .number()
      .min(0, { message: "Nájezd: nemůže být záporný" })
      .max(2_000_000, { message: "Nájezd: zadejte reálnou hodnotu" }),
  ),
  ownVin: text(17, "VIN"),
  ownCondition: text(1000, "Stav vozu"),
});

export type InquiryVehicle = {
  name: string;
  url: string;
  price?: string;
  vin?: string | null;
  inventoryNumber?: string | null;
};

/** `lead` is null when the form is invalid; `errors` then holds one message per field. */
export type InquiryResult = {
  lead: TablesInsert<"leads"> | null;
  errors: Record<string, string>;
};

const fieldErrors = (error: z.ZodError): Record<string, string> => {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
};

/** Drops empty values so the dealer's e-mail lists only what is known. */
const compact = (entries: Record<string, string | null | undefined>) =>
  Object.fromEntries(Object.entries(entries).filter(([, v]) => v != null && String(v).trim() !== ""));

const vehicleLabel = (vehicle: InquiryVehicle) =>
  vehicle.inventoryNumber ? `${vehicle.name} (Ev.č. ${vehicle.inventoryNumber})` : vehicle.name;

/**
 * Validates the form and builds the lead the site saves and e-mails to the
 * dealer. The lead always names the vehicle the visitor was looking at, so
 * nobody has to type it into the message.
 */
export function buildVehicleLead(
  mode: InquiryMode,
  values: Record<string, string>,
  vehicle: InquiryVehicle,
): InquiryResult {
  const vehicleFacts = {
    "Odkaz na vůz": vehicle.url,
    "Cena vozu": vehicle.price,
    "VIN vozu": vehicle.vin,
    "Ev. číslo": vehicle.inventoryNumber,
  };

  if (mode === "inquiry") {
    const parsed = inquirySchema.safeParse(values);
    if (!parsed.success) return { lead: null, errors: fieldErrors(parsed.error) };
    const v = parsed.data;
    return {
      errors: {},
      lead: {
        type: "vehicle-inquiry",
        name: v.name,
        email: v.email,
        phone: v.phone,
        vehicle_model: vehicleLabel(vehicle),
        message: v.message,
        metadata: compact({ ...vehicleFacts, "Preferovaný termín prohlídky": v.preferredTime }),
      },
    };
  }

  const parsed = tradeInSchema.safeParse(values);
  if (!parsed.success) return { lead: null, errors: fieldErrors(parsed.error) };
  const v = parsed.data;
  return {
    errors: {},
    lead: {
      type: "trade-in",
      name: v.name,
      email: v.email,
      phone: v.phone,
      vehicle_model: vehicleLabel(vehicle),
      message: v.message,
      metadata: compact({
        "Zájem o vůz": vehicleLabel(vehicle),
        ...vehicleFacts,
        "Protiúčet – vůz": v.ownModel,
        "Protiúčet – rok výroby": String(v.ownYear),
        "Protiúčet – nájezd": `${v.ownMileage.toLocaleString("cs-CZ")} km`,
        "Protiúčet – VIN": v.ownVin.toUpperCase(),
        "Protiúčet – stav": v.ownCondition,
      }),
    },
  };
}
