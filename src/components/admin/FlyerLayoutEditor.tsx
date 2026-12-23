import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Rnd } from "react-rnd";
import { QRCodeSVG } from "qrcode.react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { Copy, Download, ImagePlus, Layers, Printer, Redo2, Save, Trash2, Undo2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { DbVehicle } from "@/hooks/useVehicles";
import { useToast } from "@/hooks/use-toast";
import logo from "@/assets/logo-pardubice.webp";
import { changeOrientation, constrainElement, FLYER_FIELDS, FLYER_FONTS, flyerDocumentSchema, flyerEquipmentKey, flyerEquipmentReady, flyerEquipmentText, flyerTextOverflows, initialFlyer, linkFlyerVehicleFields, newElement, pageSize, resolveFlyerText, vehicleFields, type FlyerDocument, type FlyerElement } from "@/lib/flyerEditor";

const LAST_DESIGN_ID = "00000000-0000-4000-8000-000000000001";
const queryKey = ["last-vehicle-flyer-layout"];
interface Props { open: boolean; onOpenChange: (open: boolean) => void; onLegacy: () => void; vehicle: DbVehicle; siteUrl: string }

function ElementContent({ element: e, fields, photo }: { element: FlyerElement; fields: Record<string, string>; photo: string }) {
  const style: CSSProperties = { width: "100%", height: "100%", boxSizing: "border-box", border: `${e.borderWidth}px solid ${e.borderColor}`, borderRadius: e.radius, padding: e.padding, background: e.background, color: e.color, fontFamily: e.fontFamily, fontSize: e.fontSize, fontWeight: e.bold ? 700 : 400, fontStyle: e.italic ? "italic" : "normal", textAlign: e.align, lineHeight: 1.25, overflow: "hidden", whiteSpace: "pre-wrap", overflowWrap: "anywhere" };
  const src = e.src === "{{fotografie}}" ? photo : e.src;
  return <div style={style} data-flyer-content>
    {e.kind === "text" && resolveFlyerText(e.text, fields)}
    {e.kind === "image" && (src ? <img crossOrigin="anonymous" src={src} alt={e.label} draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <div style={{ fontSize: 16, textAlign: "center" }}>Bez fotografie</div>)}
    {e.kind === "qr" && <QRCodeSVG value={fields.odkaz} title={`Detail vozu: ${fields.odkaz}`} size={Math.max(16, Math.min(e.width, e.height) - 2 * e.padding - 2 * e.borderWidth)} style={{ maxWidth: "100%", maxHeight: "100%" }} bgColor="#ffffff" fgColor="#000000" level="M" marginSize={2} />}
  </div>;
}

export default function FlyerLayoutEditor({ open, onOpenChange, onLegacy, vehicle, siteUrl }: Props) {
  const { toast } = useToast(), qc = useQueryClient();
  const [doc, setDoc] = useState<FlyerDocument>(() => initialFlyer(logo));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<FlyerDocument[]>([]), [future, setFuture] = useState<FlyerDocument[]>([]);
  const [initialized, setInitialized] = useState(false), [savedSignature, setSavedSignature] = useState("");
  const [scale, setScale] = useState(0.65), [busy, setBusy] = useState(false), [pdf, setPdf] = useState<Blob | null>(null);
  const shell = useRef<HTMLDivElement>(null), pageRef = useRef<HTMLDivElement>(null);
  const vin = (vehicle.vin || "").trim().toUpperCase();
  const equipmentIdentity = JSON.stringify(flyerEquipmentKey(vehicle.id, vin));
  const needsEquipment = doc.elements.some(e => e.kind === "text" && /\{\{\s*výbava\s*\}\}/.test(e.text));
  const validVin = /^[A-HJ-NPR-Z0-9]{17}$/.test(vin);
  const [equipmentReview, setEquipmentReview] = useState({ identity: "", text: "", confirmed: false });
  const equipment = useQuery({
    queryKey: flyerEquipmentKey(vehicle.id, vin), enabled: open && initialized && needsEquipment && validVin,
    staleTime: Infinity, retry: false, refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("vin-decode", { body: { vin } });
      if (error) throw new Error("Výbavu se nepodařilo načíst. Zkuste to znovu.");
      return flyerEquipmentText(data);
    },
  });
  const reviewed = equipmentReview.identity === equipmentIdentity;
  const equipmentText = reviewed ? equipmentReview.text : equipment.data || "";
  const equipmentConfirmed = reviewed && equipmentReview.confirmed;
  const size = pageSize(doc.orientation), fields = vehicleFields(vehicle, siteUrl, equipmentText);
  const selected = doc.elements.find(e => e.id === selectedId);
  const photo = [...(vehicle.vehicle_images ?? [])].sort((a, b) => Number(b.is_main) - Number(a.is_main) || a.sort_order - b.sort_order)[0]?.image_url || vehicle.image_url || "";
  const [overflowIds, setOverflowIds] = useState<string[]>([]);
  const signature = JSON.stringify(doc), dirty = initialized && signature !== savedSignature;
  const saved = useQuery({ queryKey, enabled: open, queryFn: async () => {
    const { data, error } = await supabase.from("vehicle_flyer_designs").select("document").eq("id", LAST_DESIGN_ID).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return flyerDocumentSchema.parse(data.document);
  } });
  useEffect(() => {
    if (initialized || saved.isPending || saved.isError) return;
    const original = saved.data ?? initialFlyer(logo);
    const value = linkFlyerVehicleFields(original);
    setDoc(value); setSavedSignature(JSON.stringify(original)); setInitialized(true);
  }, [saved.data, saved.isPending, saved.isError, initialized]);
  const save = useMutation({ mutationFn: async (value: FlyerDocument) => {
    const checked = flyerDocumentSchema.parse(linkFlyerVehicleFields(value));
    const { error } = await supabase.from("vehicle_flyer_designs").upsert({ id: LAST_DESIGN_ID, name: "Poslední upravená cedule", vehicle_id: null, document: checked as unknown as Json });
    if (error) throw error;
    return checked;
  }, onSuccess: value => { setSavedSignature(JSON.stringify(value)); qc.setQueryData(queryKey, value); }, onError: () => toast({ title: "Ceduli se nepodařilo uložit", description: "Změny zůstávají v editoru. Zkuste Uložit vzhled znovu.", variant: "destructive" }) });
  const { mutate: autoSave, isPending: saving, isError: saveFailed } = save;
  useEffect(() => {
    if (!dirty || saving || saveFailed) return;
    const timer = window.setTimeout(() => autoSave(doc), 1200);
    return () => window.clearTimeout(timer);
  }, [doc, dirty, saving, saveFailed, autoSave]);
  useEffect(() => {
    if (!dirty) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  useEffect(() => { setPdf(null); }, [signature, vehicle.id, vin, equipmentText, equipmentConfirmed]);
  useEffect(() => {
    const update = () => setScale(Math.min(1, Math.max(0.15, ((shell.current?.clientWidth ?? 600) - 24) / size.width)));
    update(); const observer = new ResizeObserver(update); if (shell.current) observer.observe(shell.current);
    return () => observer.disconnect();
  }, [size.width, initialized]);
  const commit = (value: FlyerDocument) => { setHistory(h => [...h.slice(-49), doc]); setFuture([]); setDoc(linkFlyerVehicleFields(value)); };
  const patch = (changes: Partial<FlyerElement>) => {
    if (!selected) return;
    commit({ ...doc, elements: doc.elements.map(e => e.id === selected.id ? constrainElement({ ...e, ...changes }, doc.orientation) : e) });
  };
  const add = (kind: FlyerElement["kind"], changes: Partial<FlyerElement> = {}) => {
    if (doc.elements.length >= 100) { toast({ title: "Maximálně 100 prvků na ceduli" }); return; }
    const e = constrainElement(newElement(kind, changes), doc.orientation); commit({ ...doc, elements: [...doc.elements, e] }); setSelectedId(e.id);
  };
  const close = async (next: boolean) => {
    if (!next && dirty) { try { await save.mutateAsync(doc); } catch { return; } }
    onOpenChange(next);
  };
  const switchLegacy = async () => { if (dirty) { try { await save.mutateAsync(doc); } catch { return; } } onLegacy(); };
  const upload = async (file: File) => {
    try {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2000000) throw new Error("Vyberte PNG, JPEG nebo WebP do 2 MB.");
      const src = await new Promise<string>((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(file); });
      if (selected?.kind === "image") patch({ src }); else add("image", { src, label: "Vlastní logo / obrázek", width: 160, height: 120 });
    } catch (error) { toast({ title: "Obrázek se nepodařilo načíst", description: error instanceof Error ? error.message : "Zkuste jiný soubor.", variant: "destructive" }); }
  };
  const measureOverflow = () => {
    const nodes = Array.from(pageRef.current?.querySelectorAll<HTMLElement>("[data-flyer-element]") ?? []);
    return nodes.flatMap(node => {
      const content = node.querySelector<HTMLElement>("[data-flyer-content]");
      return doc.elements.find(e => e.id === node.dataset.elementId)?.kind === "text" && content && flyerTextOverflows(content) ? [node.dataset.elementId!] : [];
    });
  };
  const overflowLabel = (e: FlyerElement) => `${e.label}: „${resolveFlyerText(e.text, fields).replace(/\s+/g, " ").trim().slice(0, 80)}“`;
  useEffect(() => {
    let cancelled = false;
    const update = () => { if (!cancelled) setOverflowIds(measureOverflow()); };
    update();
    // Recheck real text metrics once web fonts are ready, not after an arbitrary delay.
    void document.fonts.ready.then(update);
    const observer = new ResizeObserver(update);
    pageRef.current?.querySelectorAll<HTMLElement>("[data-flyer-content]").forEach(node => observer.observe(node));
    return () => { cancelled = true; observer.disconnect(); };
  }, [doc, vehicle, initialized, equipmentText]);
  const copyForExport = () => {
    if (!pageRef.current) throw new Error("Cedule není připravena.");
    if (needsEquipment && !flyerEquipmentReady({ validVin, fetching: equipment.isFetching, failed: equipment.isError, text: equipmentText, confirmed: equipmentConfirmed })) throw new Error("Před tiskem zkontrolujte a potvrďte výbavu podle VIN, nebo pole výbavy odeberte.");
    const currentOverflow = measureOverflow();
    setOverflowIds(currentOverflow);
    if (currentOverflow.length) {
      setSelectedId(currentOverflow[0]);
      throw new Error(`Text se nevejde: ${doc.elements.filter(e => currentOverflow.includes(e.id)).map(overflowLabel).join("; ")}. Klikněte na červeně označený prvek a zvětšete rámeček nebo zmenšete písmo.`);
    }
    const clone = pageRef.current.cloneNode(true) as HTMLDivElement;
    clone.querySelectorAll("[data-editor-only]").forEach(n => n.remove());
    clone.querySelectorAll<HTMLElement>("[data-flyer-element]").forEach(n => { n.style.outline = "none"; });
    clone.style.transform = "none"; clone.style.margin = "0";
    return clone;
  };
  const readyImages = async (node: HTMLElement) => {
    await document.fonts.ready;
    await Promise.all(Array.from(node.querySelectorAll("img")).map(async img => {
      if (!img.complete) await img.decode();
      if (!img.naturalWidth) throw new Error("Některý obrázek se nenačetl. Změňte jej nebo odeberte před tiskem.");
    }));
  };
  const preparePdf = async () => {
    setBusy(true); let wrapper: HTMLDivElement | undefined;
    try {
      const clone = copyForExport(); wrapper = document.createElement("div");
      Object.assign(wrapper.style, { position: "fixed", left: "-20000px", top: "0", width: `${size.width}px`, background: "#ffffff" });
      wrapper.appendChild(clone); document.body.appendChild(wrapper); await readyImages(clone);
      const canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: "#ffffff", width: size.width, height: size.height, logging: false });
      const result = new jsPDF({ orientation: doc.orientation, unit: "mm", format: "a4", compress: true });
      result.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, size.mmWidth, size.mmHeight); setPdf(result.output("blob"));
      toast({ title: "PDF připraveno", description: "Klikněte na Stáhnout PDF. Soubor obsahuje jednu stránku A4." });
    } catch (error) { toast({ title: "PDF se nepodařilo připravit", description: error instanceof Error ? error.message : "Zkuste to znovu.", variant: "destructive" }); }
    finally { wrapper?.remove(); setBusy(false); }
  };
  const download = async () => {
    if (!pdf) return;
    const file = new File([pdf], "prodejni-cedule-a4.pdf", { type: "application/pdf" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: vehicle.name }); return; } catch (error) { if ((error as DOMException).name === "AbortError") return; }
    }
    const url = URL.createObjectURL(pdf); const a = document.createElement("a"); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  };
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) { toast({ title: "Povolte otevření tiskového okna", variant: "destructive" }); return; }
    try {
      const clone = copyForExport();
      w.document.title = `Prodejní cedule – ${vehicle.name}`;
      document.querySelectorAll('link[rel="stylesheet"], style').forEach(n => w.document.head.appendChild(n.cloneNode(true)));
      const css = w.document.createElement("style"); css.textContent = `@page {size:${size.mmWidth}mm ${size.mmHeight}mm;margin:0} html,body{margin:0!important;padding:0!important;background:white!important} html,body{width:${size.mmWidth}mm!important;height:${size.mmHeight}mm!important;overflow:hidden!important} body *{visibility:visible!important} body{-webkit-print-color-adjust:exact;print-color-adjust:exact} [data-flyer-page]{width:${size.mmWidth}mm!important;height:${size.mmHeight}mm!important} @media print{.print-control{display:none}}`;
      w.document.head.appendChild(css);
      // Preserve CSS-pixel coordinates on paper via a uniformly scaled inner page.
      const inner = w.document.createElement("div"); inner.style.cssText = `width:${size.mmWidth}mm;height:${size.mmHeight}mm;overflow:hidden;`;
      clone.removeAttribute("data-flyer-page"); clone.style.transformOrigin = "top left"; clone.style.transform = `scale(${size.mmWidth / (size.width * 25.4 / 96)})`;
      inner.appendChild(clone); w.document.body.appendChild(inner);
      const button = w.document.createElement("button"); button.className = "print-control"; button.textContent = "Tisknout / uložit jako PDF"; button.onclick = () => w.print(); w.document.body.prepend(button);
      Promise.all([w.document.fonts.ready, ...Array.from(w.document.images).map(i => i.decode())]).then(() => { w.focus(); w.print(); }).catch(() => toast({ title: "Zkontrolujte obrázky v tiskovém okně", variant: "destructive" }));
    } catch (error) { w.close(); toast({ title: "Tisk není připraven", description: error instanceof Error ? error.message : "Zkontrolujte ceduli.", variant: "destructive" }); }
  };
  const numeric = (key: "x" | "y" | "width" | "height" | "fontSize" | "borderWidth" | "radius" | "padding", name: string, min = 0, max = 2000) => <label className="space-y-1 text-xs">{name}<Input aria-label={name} type="number" min={min} max={max} value={Math.round(selected?.[key] ?? 0)} onChange={e => { const n = e.currentTarget.valueAsNumber; if (Number.isFinite(n)) patch({ [key]: Math.max(min, Math.min(max, n)) }); }} /></label>;

  return <Dialog open={open} onOpenChange={next => { void close(next); }}><DialogContent className="max-w-[1500px] w-[96vw] max-h-[96dvh] overflow-y-auto">
    <DialogHeader><DialogTitle className="flex items-center gap-2"><Layers className="w-5 h-5" />Editor prodejní cedule</DialogTitle><DialogDescription>{vehicle.name} • A4 • Ukládá se vzhled. Propojené údaje, fotografie a QR odkaz vždy patří tomuto vozu.</DialogDescription></DialogHeader>
    {saved.isError ? <div className="p-6 space-y-3"><p>Uloženou ceduli se nepodařilo načíst. Zkuste to znovu, aby se nepřepsal váš návrh.</p><Button onClick={() => saved.refetch()}>Načíst znovu</Button></div> : !initialized ? <p>Načítám poslední ceduli…</p> : <>
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        <Button size="sm" onClick={() => add("text")}>+ Text</Button><Button size="sm" variant="outline" onClick={() => add("frame")}>+ Rámeček</Button><Button size="sm" variant="outline" onClick={() => add("image", { src: logo, label: "Logo", width: 160, height: 120 })}>+ Logo</Button><Button size="sm" variant="outline" onClick={() => add("image", { src: "{{fotografie}}", label: "Fotografie vozu", width: 360, height: 240 })}>+ Fotografie vozu</Button><Button size="sm" variant="outline" onClick={() => add("qr", { width: 160, height: 160 })}>+ QR kód</Button>
        <Button size="sm" variant="ghost" aria-label="Zpět" disabled={!history.length} onClick={() => { setFuture(f => [doc, ...f]); setDoc(history[history.length - 1]); setHistory(h => h.slice(0, -1)); }}><Undo2 className="w-4 h-4" /></Button>
        <Button size="sm" variant="ghost" aria-label="Znovu" disabled={!future.length} onClick={() => { setHistory(h => [...h, doc]); setDoc(future[0]); setFuture(f => f.slice(1)); }}><Redo2 className="w-4 h-4" /></Button>
        <span role="status" className="text-xs text-muted-foreground ml-auto">{save.isPending ? "Ukládám vzhled…" : save.isError ? "Uložení selhalo" : dirty ? "Neuložené změny" : "Vzhled uložen"}</span>
      </div>
      {needsEquipment && <section className="rounded-lg border p-3 space-y-2" aria-label="Výbava aktuálního vozu">
        <h3 className="text-sm font-semibold">Výbava podle VIN — {vehicle.name}</h3>
        <p className="text-xs text-muted-foreground">VIN: {vin || "není vyplněn"}. AI připravuje typickou výbavu podle dekódované značky, modelu, roku a verze. Nejde o ověřený tovární seznam tohoto kusu. Opravte návrh podle skutečného vozu a potvrďte jej před tiskem. Výsledek se neukládá do společného vzhledu ani do inzerátu.</p>
        {!validVin ? <p role="alert" className="text-sm text-destructive">Vyplňte u vozu platný 17místný VIN nebo odeberte pole výbavy.</p> : equipment.isFetching ? <p role="status">Generuji návrh výbavy podle VIN…</p> : equipment.isError ? <div role="alert"><p className="text-sm text-destructive">{equipment.error.message}</p><Button size="sm" variant="outline" onClick={() => equipment.refetch()}>Zkusit výbavu znovu</Button></div> : equipmentText && <>
          <label className="text-xs block">Návrh výbavy pro tento vůz<Textarea aria-label="Návrh výbavy pro tento vůz" value={equipmentText} maxLength={12000} rows={3} onChange={e => setEquipmentReview({ identity: equipmentIdentity, text: e.target.value, confirmed: false })} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={equipmentConfirmed} onChange={e => setEquipmentReview({ identity: equipmentIdentity, text: equipmentText, confirmed: e.target.checked })} />Zkontroloval jsem výbavu podle skutečného vozu</label>
        </>}
      </section>}
      {overflowIds.length > 0 && <div role="alert" className="rounded-lg border border-destructive bg-destructive/10 p-3 space-y-2">
        <p className="text-sm font-semibold text-destructive">Text se nevejde do rámečku ({overflowIds.length}). Tisk a PDF čekají na opravu.</p>
        <p className="text-xs">Červeně jsou označené problémové rámečky i položky seznamu. Kliknutím níže otevřete jejich vlastnosti; zvětšete výšku nebo šířku, zmenšete písmo nebo zkraťte text.</p>
        <div className="flex flex-wrap gap-2">{doc.elements.filter(e => overflowIds.includes(e.id)).map(e => <Button key={e.id} size="sm" variant="outline" className="h-auto whitespace-normal text-left border-destructive text-destructive" onClick={() => setSelectedId(e.id)}>Opravit {overflowLabel(e)}</Button>)}</div>
      </div>}
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)_260px]">
        <aside className="space-y-4 min-w-0">
          <label className="text-xs block space-y-1">Formát papíru<Select value={doc.orientation} onValueChange={v => commit(changeOrientation(doc, v as FlyerDocument["orientation"]))}><SelectTrigger aria-label="Formát papíru"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="landscape">A4 na šířku</SelectItem><SelectItem value="portrait">A4 na výšku</SelectItem></SelectContent></Select></label>
          <div><h3 className="text-sm font-semibold mb-2">Prvky cedule</h3><p className="text-xs text-muted-foreground mb-2">Klikněte na prvek. Přetažením jej posunete, rohy změníte velikost.</p><div className="max-h-72 overflow-y-auto space-y-1">{[...doc.elements].reverse().map(e => <button key={e.id} className={`w-full text-left text-sm rounded border px-3 py-2 ${overflowIds.includes(e.id) ? "border-destructive bg-destructive/10 text-destructive" : selectedId === e.id ? "border-primary bg-primary/10" : "border-border"}`} onClick={() => setSelectedId(e.id)}>{e.label}{overflowIds.includes(e.id) && <span className="block text-xs">⚠ Text se nevejde</span>}</button>)}</div></div>
          <div><h3 className="text-sm font-semibold mb-2">Údaje aktuálního vozu</h3><p className="text-xs text-muted-foreground mb-2">Vložte propojené pole do vybraného textu. U dalšího vozu se údaj změní automaticky.</p><div className="flex flex-wrap gap-1">{FLYER_FIELDS.map(([key, label]) => <Button key={key} variant="outline" size="sm" className="h-7 text-xs" onClick={() => selected?.kind === "text" ? patch({ text: selected.text + `{{${key}}}` }) : add("text", { label, text: `{{${key}}}` })}>{label}</Button>)}</div></div>
          <Button variant="ghost" className="text-xs" onClick={() => { if (window.confirm("Nahradit vlastní rozložení výchozí cedulí? Změnu lze vrátit tlačítkem Zpět.")) { commit(initialFlyer(logo)); setSelectedId(null); } }}>Obnovit výchozí rozložení</Button>
        </aside>
        <div ref={shell} className="min-w-0 rounded-lg border bg-muted/40 p-3 overflow-hidden">
          <div className="mx-auto" style={{ width: size.width * scale, height: size.height * scale }}>
            <div ref={pageRef} data-flyer-page data-testid="flyer-page" style={{ position: "relative", width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: "top left", background: "#ffffff", color: "#102038" }}>
              {doc.elements.map(e => <Rnd key={e.id} scale={scale} bounds="parent" size={{ width: e.width, height: e.height }} position={{ x: e.x, y: e.y }} minWidth={16} minHeight={16} enableResizing={selectedId === e.id} onMouseDown={() => setSelectedId(e.id)} onTouchStart={() => setSelectedId(e.id)} onDragStop={(_, d) => { setSelectedId(e.id); commit({ ...doc, elements: doc.elements.map(v => v.id === e.id ? constrainElement({ ...v, x: d.x, y: d.y }, doc.orientation) : v) }); }} onResizeStop={(_, __, ref, ___, position) => commit({ ...doc, elements: doc.elements.map(v => v.id === e.id ? constrainElement({ ...v, width: ref.offsetWidth, height: ref.offsetHeight, ...position }, doc.orientation) : v) })} style={{ outline: overflowIds.includes(e.id) ? "3px solid hsl(var(--destructive))" : selectedId === e.id ? "2px dashed #3b82f6" : "none", outlineOffset: 2 }} data-flyer-element data-element-id={e.id} data-overflow={overflowIds.includes(e.id)} data-testid={`flyer-element-${e.id}`}>
                <ElementContent element={e} fields={fields} photo={photo} />
              </Rnd>)}
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-3">Náhled {size.mmWidth} × {size.mmHeight} mm. Překryvy jsou dovolené; text musí vejít do svého rámečku.</p>
        </div>
        <aside className="space-y-3 min-w-0">
          <h3 className="text-sm font-semibold">Vlastnosti prvku</h3>
          {!selected ? <p className="text-sm text-muted-foreground">Vyberte text, rámeček nebo obrázek v náhledu či seznamu.</p> : <>
            {overflowIds.includes(selected.id) && <p className="rounded border border-destructive bg-destructive/10 p-2 text-xs text-destructive">Tento text se nevejde. Zvětšete Šířku nebo Výšku, zmenšete Velikost písma nebo upravte Text prvku. Červené označení po opravě zmizí.</p>}
            <label className="text-xs block">Název prvku<Input aria-label="Název prvku" value={selected.label} maxLength={120} onChange={e => patch({ label: e.target.value })} /></label>
            {selected.kind === "text" && <label className="text-xs block">Text prvku<Textarea aria-label="Text prvku" rows={5} value={selected.text} maxLength={12000} onChange={e => patch({ text: e.target.value })} placeholder="Vlastní text nebo {{název}}" /></label>}
            {selected.kind === "qr" && <div className="text-xs rounded border p-2 space-y-2"><p>QR kód vždy otevře tento konkrétní vůz. Odkaz se mění automaticky; rozměry a vzhled zůstávají uložené.</p><a href={fields.odkaz} target="_blank" rel="noopener noreferrer" className="underline break-all" aria-label="Otevřít odkaz QR kódu">{fields.odkaz}</a></div>}
            <div className="grid grid-cols-2 gap-2">{numeric("x", "Pozice X", 0, size.width)}{numeric("y", "Pozice Y", 0, size.height)}{numeric("width", "Šířka", 16, size.width)}{numeric("height", "Výška", 16, size.height)}</div>
            {selected.kind === "text" && <>
              <label className="text-xs block space-y-1">Údaj z aktuálního vozu<Select value={FLYER_FIELDS.find(([key]) => selected.text === `{{${key}}}`)?.[0] ?? "custom"} onValueChange={key => key === "custom" ? patch({ label: "Vlastní text", text: resolveFlyerText(selected.text, fields) }) : patch({ label: FLYER_FIELDS.find(([value]) => value === key)![1], text: `{{${key}}}` })}><SelectTrigger aria-label="Údaj z aktuálního vozu"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="custom">Vlastní pevný text</SelectItem>{FLYER_FIELDS.map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent></Select></label>
              <p className="text-xs text-muted-foreground">Pro údaje auta vyberte propojené pole, nepište je napevno. Rozměry a písmo zůstanou zachované. Vlastní pevný text se mezi vozy nemění.</p>
              <p className="text-xs rounded border p-2" data-testid="flyer-resolved-text">Aktuálně na ceduli: {resolveFlyerText(selected.text, fields)}</p>
              <Select value={selected.fontFamily} onValueChange={v => patch({ fontFamily: v as FlyerElement["fontFamily"] })}><SelectTrigger aria-label="Typ písma"><SelectValue /></SelectTrigger><SelectContent>{FLYER_FONTS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select>
              {numeric("fontSize", "Velikost písma", 6, 160)}
              <div className="flex gap-1"><Button size="sm" variant={selected.bold ? "default" : "outline"} onClick={() => patch({ bold: !selected.bold })}>Tučné</Button><Button size="sm" variant={selected.italic ? "default" : "outline"} onClick={() => patch({ italic: !selected.italic })}>Kurzíva</Button></div>
              <Select value={selected.align} onValueChange={v => patch({ align: v as FlyerElement["align"] })}><SelectTrigger aria-label="Zarovnání textu"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="left">Vlevo</SelectItem><SelectItem value="center">Na střed</SelectItem><SelectItem value="right">Vpravo</SelectItem></SelectContent></Select>
              <label className="flex justify-between text-xs">Barva textu<input aria-label="Barva textu" type="color" value={selected.color} onChange={e => patch({ color: e.target.value })} /></label>
            </>}
            {selected.kind === "image" && <><label className="block text-xs">Nahrát logo / obrázek<input aria-label="Nahrát logo nebo obrázek" className="block w-full text-xs mt-1" type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { if (e.target.files?.[0]) void upload(e.target.files[0]); e.target.value = ""; }} /></label><p className="text-xs text-muted-foreground">PNG, JPEG, WebP do 2 MB. Uloží se s návrhem cedule, fotografie v nabídce se nemění.</p><Button size="sm" variant="outline" onClick={() => patch({ src: "{{fotografie}}" })}><ImagePlus className="w-4 h-4 mr-1" />Použít fotografii vozu</Button></>}
            <div className="grid grid-cols-2 gap-2">{numeric("borderWidth", "Síla rámečku", 0, 20)}{numeric("radius", "Zaoblení", 0, 100)}{numeric("padding", "Vnitřní okraj", 0, 60)}</div>
            <label className="flex justify-between text-xs">Barva rámečku<input aria-label="Barva rámečku" type="color" value={selected.borderColor} onChange={e => patch({ borderColor: e.target.value })} /></label>
            <label className="flex justify-between text-xs">Barva pozadí<input aria-label="Barva pozadí" type="color" value={selected.background === "transparent" ? "#ffffff" : selected.background} onChange={e => patch({ background: e.target.value })} /></label><Button size="sm" variant="ghost" onClick={() => patch({ background: "transparent" })}>Průhledné pozadí</Button>
            <div className="flex flex-wrap gap-1"><Button size="sm" variant="outline" onClick={() => add(selected.kind, { ...selected, id: crypto.randomUUID(), label: `${selected.label} – kopie`, x: selected.x + 20, y: selected.y + 20 })}><Copy className="w-3 h-3 mr-1" />Duplikovat</Button><Button size="sm" variant="destructive" onClick={() => { commit({ ...doc, elements: doc.elements.filter(e => e.id !== selected.id) }); setSelectedId(null); }}><Trash2 className="w-3 h-3 mr-1" />Odebrat prvek</Button></div>
            <div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => commit({ ...doc, elements: [...doc.elements.filter(e => e.id !== selected.id), selected] })}>Do popředí</Button><Button size="sm" variant="outline" onClick={() => commit({ ...doc, elements: [selected, ...doc.elements.filter(e => e.id !== selected.id)] })}>Do pozadí</Button></div>
          </>}
        </aside>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
        <Button variant="ghost" onClick={() => { void switchLegacy(); }}>Původní leták</Button><Button variant="outline" onClick={() => { void close(false); }}>Zavřít</Button><Button variant="outline" disabled={save.isPending} onClick={() => save.mutate(doc)}><Save className="w-4 h-4 mr-2" />Uložit vzhled</Button><Button variant="outline" disabled={busy} onClick={preparePdf}>{busy ? "Připravuji PDF…" : "Připravit PDF"}</Button>{pdf && <Button onClick={download}><Download className="w-4 h-4 mr-2" />Stáhnout PDF</Button>}<Button onClick={print}><Printer className="w-4 h-4 mr-2" />Tisknout ceduli</Button>
      </div>
    </>}
  </DialogContent></Dialog>;
}
