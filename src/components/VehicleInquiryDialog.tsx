import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { CheckCircle2, Repeat, Send, X } from "lucide-react";
import { DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useCreateLead } from "@/hooks/useLeads";
import { buildVehicleLead, type InquiryMode, type InquiryVehicle } from "@/lib/vehicleInquiry";

interface VehicleInquiryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: InquiryMode;
  onModeChange: (mode: InquiryMode) => void;
  vehicle: InquiryVehicle;
}

const EMPTY: Record<string, string> = {
  name: "", email: "", phone: "", message: "", preferredTime: "",
  ownModel: "", ownYear: "", ownMileage: "", ownVin: "", ownCondition: "",
};

const inputClass =
  "w-full bg-secondary text-secondary-foreground border border-border rounded-md px-3 py-2.5 text-base md:text-sm focus:ring-1 focus:ring-primary outline-none placeholder:text-muted-foreground";
const labelClass = "text-xs font-semibold text-foreground uppercase tracking-wider block mb-1.5";

const VehicleInquiryDialog = ({ open, onOpenChange, mode, onModeChange, vehicle }: VehicleInquiryDialogProps) => {
  const { toast } = useToast();
  const createLead = useCreateLead();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  // Hidden field real visitors never see; a filled value marks an automated submission.
  const [website, setWebsite] = useState("");

  useEffect(() => {
    if (open) {
      setSent(false);
      setErrors({});
    }
  }, [open]);

  const set = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setValues((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createLead.isPending) return;
    const result = buildVehicleLead(mode, values, vehicle);
    if (!result.lead) {
      setErrors(result.errors);
      return;
    }
    if (website) {
      setSent(true);
      return;
    }
    try {
      await createLead.mutateAsync(result.lead);
      setSent(true);
      setValues(EMPTY);
    } catch {
      toast({
        title: "Poptávku se nepodařilo odeslat",
        description: "Zkuste to prosím znovu, nebo zavolejte na +420 603 559 767.",
        variant: "destructive",
      });
    }
  };

  const field = (
    key: string,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div>
      <label htmlFor={`inquiry-${key}`} className={labelClass}>{label}</label>
      <input
        id={`inquiry-${key}`}
        value={values[key]}
        onChange={set(key)}
        aria-invalid={Boolean(errors[key])}
        className={`${inputClass} ${errors[key] ? "border-destructive" : ""}`}
        {...props}
      />
      {errors[key] && <p className="text-xs text-destructive mt-1" role="alert">{errors[key]}</p>}
    </div>
  );

  const area = (key: string, label: string, placeholder: string) => (
    <div>
      <label htmlFor={`inquiry-${key}`} className={labelClass}>{label}</label>
      <textarea
        id={`inquiry-${key}`}
        value={values[key]}
        onChange={set(key)}
        rows={3}
        maxLength={1000}
        placeholder={placeholder}
        className={`${inputClass} resize-none ${errors[key] ? "border-destructive" : ""}`}
      />
      {errors[key] && <p className="text-xs text-destructive mt-1" role="alert">{errors[key]}</p>}
    </div>
  );

  const tab = (value: InquiryMode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => { onModeChange(value); setErrors({}); }}
      className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${
        mode === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        {/* Above the fixed download and comparison bars (z-90), below toasts (z-200). */}
        <DialogOverlay className="z-[110]" />
        <DialogPrimitive.Content
          className="deep-card fixed left-1/2 top-1/2 z-[110] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 max-h-[92dvh] overflow-y-auto p-5 md:p-6 focus:outline-none"
          // Opaque version of .deep-card: the page text must not show through the form.
          style={{ background: "linear-gradient(180deg, hsl(218 42% 12%) 0%, hsl(218 42% 8%) 100%)" }}
        >
          <DialogPrimitive.Close
            className="absolute right-3 top-3 rounded-full p-2 text-muted-foreground hover:text-foreground"
            aria-label="Zavřít"
          >
            <X className="h-5 w-5" />
          </DialogPrimitive.Close>

          <DialogPrimitive.Title className="pr-8 text-xl font-bold text-foreground">
            {mode === "inquiry" ? "Mám zájem o tento vůz" : "Nabídnout vůz na protiúčet"}
          </DialogPrimitive.Title>
          <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">
            {vehicle.name}
            {vehicle.price ? ` · ${vehicle.price}` : ""}
          </DialogPrimitive.Description>

          {sent ? (
            <div className="py-8 text-center" role="status">
              <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
              <p className="mt-4 text-lg font-semibold text-foreground">Poptávka přijata</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Ozveme se vám co nejdříve, obvykle v pracovní dny 8:00–17:00.
              </p>
              <button type="button" onClick={() => onOpenChange(false)} className="outline-button mt-6">
                Zpět na vůz
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
              <div role="tablist" aria-label="Typ poptávky" className="flex gap-1 rounded-lg border border-border bg-secondary/60 p-1">
                {tab("inquiry", "Mám zájem")}
                {tab("trade-in", "Protiúčet")}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {field("name", "Jméno *", { autoComplete: "name", maxLength: 100 })}
                {field("phone", "Telefon *", { type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 30 })}
              </div>
              {field("email", "E-mail *", { type: "email", inputMode: "email", autoComplete: "email", maxLength: 255 })}

              {mode === "inquiry" ? (
                field("preferredTime", "Kdy se vám hodí prohlídka", {
                  maxLength: 120,
                  placeholder: "např. sobota dopoledne",
                })
              ) : (
                <div className="space-y-4 rounded-lg border border-border p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Repeat className="h-4 w-4 text-primary" /> Váš vůz na protiúčet
                  </p>
                  {field("ownModel", "Značka a model *", { maxLength: 120, placeholder: "např. Dodge Durango 3,6" })}
                  <div className="grid grid-cols-2 gap-4">
                    {field("ownYear", "Rok výroby *", { inputMode: "numeric", maxLength: 4 })}
                    {field("ownMileage", "Nájezd (km) *", { inputMode: "numeric", maxLength: 9 })}
                  </div>
                  {field("ownVin", "VIN (nepovinné)", { maxLength: 17, autoCapitalize: "characters" })}
                  {area("ownCondition", "Stav vozu", "Technický stav, závady, výbava, STK…")}
                </div>
              )}

              {area("message", "Zpráva", "Na co se chcete zeptat?")}

              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              <button
                type="submit"
                disabled={createLead.isPending}
                className="chrome-button w-full flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {createLead.isPending ? "Odesílám…" : "Odeslat poptávku"}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Údaje použijeme jen k vyřízení této poptávky.
              </p>
            </form>
          )}
        </DialogPrimitive.Content>
      </DialogPortal>
    </DialogPrimitive.Root>
  );
};

export default VehicleInquiryDialog;
