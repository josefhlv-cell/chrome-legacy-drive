import { z } from "zod";
import { formatPrice, priceWithVatFromNet } from "@/data/vehicles";
import type { DbVehicle } from "@/hooks/useVehicles";
import { vehicleQrUrl } from "./vehicleQr";

export const FLYER_FONTS = ["Montserrat", "Playfair Display", "Arial", "Georgia", "Verdana", "Times New Roman", "Courier New"] as const;
export const flyerElementSchema = z.object({
  id: z.string().min(1), kind: z.enum(["text", "frame", "image", "qr"]),
  label: z.string().max(120), text: z.string().max(12000), src: z.string().max(3000000),
  x: z.number().finite().nonnegative(), y: z.number().finite().nonnegative(),
  width: z.number().finite().min(16), height: z.number().finite().min(16),
  fontSize: z.number().min(6).max(160), fontFamily: z.enum(FLYER_FONTS),
  bold: z.boolean(), italic: z.boolean(), align: z.enum(["left", "center", "right"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/), background: z.string().regex(/^(transparent|#[0-9a-fA-F]{6})$/),
  borderColor: z.string().regex(/^#[0-9a-fA-F]{6}$/), borderWidth: z.number().min(0).max(20),
  radius: z.number().min(0).max(100), padding: z.number().min(0).max(60),
});
export type FlyerElement = z.infer<typeof flyerElementSchema>;
export const flyerDocumentSchema = z.object({ version: z.literal(1), orientation: z.enum(["landscape", "portrait"]), elements: z.array(flyerElementSchema).max(100) }).superRefine((doc, ctx) => {
  const { width, height } = pageSize(doc.orientation);
  const ids = new Set<string>();
  doc.elements.forEach((e, i) => {
    if (ids.has(e.id) || e.x + e.width > width + 0.1 || e.y + e.height > height + 0.1) ctx.addIssue({ code: "custom", path: ["elements", i], message: "Prvek musí být celý na stránce a mít jedinečné ID." });
    ids.add(e.id);
    if (e.src && !safeImageSource(e.src)) ctx.addIssue({ code: "custom", path: ["elements", i, "src"], message: "Neplatný zdroj obrázku." });
  });
});
export type FlyerDocument = z.infer<typeof flyerDocumentSchema>;
export function pageSize(orientation: FlyerDocument["orientation"]) { return orientation === "landscape" ? { width: 1123, height: 794, mmWidth: 297, mmHeight: 210 } : { width: 794, height: 1123, mmWidth: 210, mmHeight: 297 }; }
export function safeImageSource(src: string) { return src === "{{fotografie}}" || /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(src) || /^https:\/\//.test(src) || (/^\//.test(src) && !src.startsWith("//")); }
export function newElement(kind: FlyerElement["kind"], patch: Partial<FlyerElement> = {}): FlyerElement {
  return { id: crypto.randomUUID(), kind, label: kind === "text" ? "Text" : kind === "frame" ? "Rámeček" : kind === "qr" ? "QR kód" : "Obrázek", text: kind === "text" ? "Vlastní text" : "", src: "", x: 40, y: 40, width: 300, height: 100, fontSize: 24, fontFamily: "Montserrat", bold: false, italic: false, align: "left", color: "#102038", background: "transparent", borderColor: "#102038", borderWidth: kind === "frame" ? 2 : 0, radius: 0, padding: kind === "text" ? 10 : 0, ...patch };
}
export function constrainElement(e: FlyerElement, orientation: FlyerDocument["orientation"]): FlyerElement {
  const p = pageSize(orientation);
  const width = Math.max(16, Math.min(p.width, e.width)), height = Math.max(16, Math.min(p.height, e.height));
  return { ...e, width, height, x: Math.max(0, Math.min(p.width - width, e.x)), y: Math.max(0, Math.min(p.height - height, e.y)) };
}
export function changeOrientation(doc: FlyerDocument, orientation: FlyerDocument["orientation"]): FlyerDocument {
  const a = pageSize(doc.orientation), b = pageSize(orientation);
  return { ...doc, orientation, elements: doc.elements.map(e => constrainElement({ ...e, x: e.x / a.width * b.width, y: e.y / a.height * b.height, width: e.width / a.width * b.width, height: e.height / a.height * b.height }, orientation)) };
}
export const FLYER_FIELDS = [
  ["název", "Název vozu"], ["rok", "Rok"], ["nájezd", "Nájezd"], ["cena", "Cena"], ["dph", "Řádek DPH"], ["motor", "Motor"], ["palivo", "Palivo"], ["převodovka", "Převodovka"], ["výkon", "Výkon"], ["barva", "Barva"], ["vin", "VIN"], ["výbava", "Výbava podle VIN"], ["popis", "Popis"], ["odkaz", "Odkaz na vůz"],
] as const;
// Older layouts may contain literal values in named vehicle fields. Preserve
// their geometry and styling, but store the field token rather than car data.
export function linkFlyerVehicleFields(doc: FlyerDocument): FlyerDocument {
  return { ...doc, elements: doc.elements.map(e => {
    if (e.kind === "qr") return { ...e, text: "{{odkaz}}" };
    if (e.kind === "text" && ["Výbava / vlastní text", "Výbava", "Výbava podle VIN"].includes(e.label)) return { ...e, label: "Výbava podle VIN", text: "{{výbava}}" };
    if (e.kind !== "text" || /\{\{[^{}]+\}\}/.test(e.text)) return e;
    const field = FLYER_FIELDS.find(([, label]) => label === e.label);
    if (!field) return e;
    return { ...e, text: `{{${field[0]}}}` };
  }) };
}
export function vehicleFields(v: DbVehicle, _siteUrl: string, equipment = ""): Record<string, string> {
  return { název: v.name || "", rok: String(v.year || ""), nájezd: v.mileage == null ? "" : `${v.mileage.toLocaleString("cs-CZ")} km`, cena: formatPrice(v.price_with_vat), dph: v.show_vat ? `Bez DPH • S DPH ${formatPrice(priceWithVatFromNet(v.price_with_vat))}` : "", motor: v.engine || "", palivo: v.fuel || "", převodovka: v.transmission || "", výkon: v.power || "", barva: v.color || "", vin: v.vin || "", výbava: equipment, popis: v.description || "", odkaz: vehicleQrUrl(v.id) };
}
export function flyerEquipmentKey(vehicleId: string, vin: string) { return ["flyer-vin-equipment", vehicleId, vin.trim().toUpperCase()] as const; }
export function flyerEquipmentReady(state: { validVin: boolean; fetching: boolean; failed: boolean; text: string; confirmed: boolean }) {
  return state.validVin && !state.fetching && !state.failed && !!state.text.trim() && state.confirmed;
}
export function flyerEquipmentText(response: unknown): string {
  const parsed = z.object({ decoded: z.object({ typicalEquipment: z.string().trim().min(1).max(12000) }) }).safeParse(response);
  if (!parsed.success) throw new Error("Dekodér nevrátil výbavu. Zkuste to znovu nebo odeberte pole výbavy.");
  return parsed.data.decoded.typicalEquipment;
}
export function resolveFlyerText(text: string, fields: Record<string, string>) { return text.replace(/\{\{([^{}]+)\}\}/g, (match, key: string) => fields[key.trim()] ?? match); }
export function initialFlyer(logo: string): FlyerDocument {
  return { version: 1, orientation: "landscape", elements: [
    newElement("frame", { label: "Vnější rám", x: 24, y: 24, width: 1075, height: 746, borderWidth: 3 }),
    newElement("image", { label: "Logo", src: logo, x: 46, y: 45, width: 140, height: 100 }),
    newElement("text", { label: "Název vozu", text: "{{název}}", x: 208, y: 44, width: 850, height: 126, fontSize: 34, bold: true }),
    newElement("image", { label: "Fotografie vozu", src: "{{fotografie}}", x: 48, y: 168, width: 560, height: 310 }),
    newElement("text", { label: "Technické údaje", text: "Rok: {{rok}}\nNajeto: {{nájezd}}\nMotor: {{motor}}\nPalivo: {{palivo}}\nPřevodovka: {{převodovka}}\nVýkon: {{výkon}}", x: 634, y: 169, width: 414, height: 300, fontSize: 25, borderWidth: 1, padding: 18 }),
    newElement("text", { label: "Výbava podle VIN", text: "{{výbava}}", x: 48, y: 500, width: 775, height: 115, fontSize: 22 }),
    newElement("qr", { label: "QR – detail vozu", x: 868, y: 492, width: 173, height: 173, padding: 8, background: "#ffffff" }),
    newElement("text", { label: "Cena", text: "{{cena}}", x: 48, y: 625, width: 775, height: 100, fontSize: 54, bold: true }),
    newElement("text", { label: "DPH", text: "{{dph}}", x: 48, y: 725, width: 990, height: 34, fontSize: 19, padding: 4 }),
  ] };
}

export function flyerTextOverflows(size: { scrollHeight: number; clientHeight: number; scrollWidth: number; clientWidth: number }) {
  return size.scrollHeight > size.clientHeight + 1 || size.scrollWidth > size.clientWidth + 1;
}
