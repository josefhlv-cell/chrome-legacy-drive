import { describe, it, expect } from "vitest";
import { changeOrientation, constrainElement, initialFlyer, newElement, flyerDocumentSchema, flyerEquipmentKey, flyerEquipmentReady, flyerEquipmentText, resolveFlyerText, vehicleFields, flyerTextOverflows, linkFlyerVehicleFields } from "./flyerEditor";
import type { DbVehicle } from "@/hooks/useVehicles";
describe("editable flyer rules", () => {
  it("repairs saved QR links without changing layout and resolves the current car", () => {
    const old = newElement("qr", { text: "https://old.example/vozidla/old-car", x: 55, width: 180 });
    const doc = linkFlyerVehicleFields({ version: 1, orientation: "landscape", elements: [old] });
    expect(doc.elements[0]).toEqual({ ...old, text: "{{odkaz}}" });
    for (const id of ["car-a", "car-b"]) expect(resolveFlyerText(doc.elements[0].text, vehicleFields({ id } as DbVehicle, "http://localhost:8080/admin"))).toBe(`https://chrysler-cz.lovable.app/vozidla/${id}`);
    expect(linkFlyerVehicleFields(doc)).toEqual(doc);
  });
  it("allows equipment export only after review of a successful current VIN result", () => {
    const ready = { validVin: true, fetching: false, failed: false, text: "DVD", confirmed: true };
    expect(flyerEquipmentReady(ready)).toBe(true);
    for (const change of [{ validVin: false }, { fetching: true }, { failed: true }, { text: " " }, { confirmed: false }]) expect(flyerEquipmentReady({ ...ready, ...change })).toBe(false);
  });
  it("keeps equipment linked instead of saving a previous car's AI text", () => {
    const old = newElement("text", { label: "Výbava / vlastní text", text: "Stará výbava", width: 775, fontSize: 22 });
    const result = linkFlyerVehicleFields({ version: 1, orientation: "landscape", elements: [old] });
    expect(result.elements[0]).toEqual({ ...old, label: "Výbava podle VIN", text: "{{výbava}}" });
    expect(resolveFlyerText(result.elements[0].text, vehicleFields({ id: "a" } as DbVehicle, "", "DVD"))).toBe("DVD");
    expect(resolveFlyerText(result.elements[0].text, vehicleFields({ id: "b" } as DbVehicle, "", "Tažné zařízení"))).toBe("Tažné zařízení");
    expect(vehicleFields({ id: "c" } as DbVehicle, "").výbava).toBe("");
  });
  it("isolates generated results by vehicle and normalized VIN", () => {
    expect(flyerEquipmentKey("a", " abc ")).toEqual(flyerEquipmentKey("a", "ABC"));
    expect(flyerEquipmentKey("a", "ABC")).not.toEqual(flyerEquipmentKey("b", "ABC"));
    expect(flyerEquipmentKey("a", "ABC")).not.toEqual(flyerEquipmentKey("a", "DEF"));
  });
  it("rejects missing AI equipment rather than substituting another car's text", () => {
    expect(flyerEquipmentText({ decoded: { typicalEquipment: " DVD, klimatizace " } })).toBe("DVD, klimatizace");
    expect(() => flyerEquipmentText({ decoded: {} })).toThrow();
    expect(() => flyerEquipmentText({ decoded: { typicalEquipment: " " } })).toThrow();
  });
  it("repairs literal named vehicle fields without changing layout or custom copy", () => {
    const title = newElement("text", { label: "Název vozu", text: "Staré auto", width: 600, fontSize: 32 });
    const custom = newElement("text", { label: "Vlastní nadpis", text: "Zavolejte nám" });
    const linked = newElement("text", { label: "Cena", text: "Cena: {{cena}}" });
    const result = linkFlyerVehicleFields({ version: 1, orientation: "landscape", elements: [title, custom, linked] });
    expect(result.elements[0]).toEqual({ ...title, text: "{{název}}" });
    expect(result.elements[1]).toEqual(custom);
    expect(result.elements[2]).toEqual(linked);
    expect(linkFlyerVehicleFields(result)).toEqual(result);
  });
  it("resolves every linked field independently for two cars while keeping one layout", () => {
    const doc = linkFlyerVehicleFields({ version: 1, orientation: "landscape", elements: [newElement("text", { label: "Název vozu", text: "Staré auto" }), newElement("text", { label: "Cena", text: "999 Kč" })] });
    const a = vehicleFields({ id: "a", name: "Town & Country", price_with_vat: 300000, show_vat: false } as DbVehicle, "https://example.cz");
    const b = vehicleFields({ id: "b", name: "RAM 1500", price_with_vat: 800000, show_vat: false } as DbVehicle, "https://example.cz");
    expect(resolveFlyerText(doc.elements[0].text, a)).toBe("Town & Country");
    expect(resolveFlyerText(doc.elements[0].text, b)).toBe("RAM 1500");
    expect(resolveFlyerText(doc.elements[1].text, b).replace(/\s/g, "")).toBe("800000Kč");
    expect(b.odkaz).toBe("https://chrysler-cz.lovable.app/vozidla/b");
    expect(doc.elements[0].text).toBe("{{název}}");
  });
  it("detects text clipping in either dimension before printing", () => {
    expect(flyerTextOverflows({ scrollHeight: 102, clientHeight: 100, scrollWidth: 300, clientWidth: 300 })).toBe(true);
    expect(flyerTextOverflows({ scrollHeight: 100, clientHeight: 100, scrollWidth: 302, clientWidth: 300 })).toBe(true);
    expect(flyerTextOverflows({ scrollHeight: 100, clientHeight: 100, scrollWidth: 300, clientWidth: 300 })).toBe(false);
  });
  it("keeps added/resized/moved frames entirely on the page", () => {
    const e = constrainElement(newElement("frame", { x: -20, y: 790, width: 1800, height: 70 }), "landscape");
    expect(e).toMatchObject({ x: 0, y: 724, width: 1123, height: 70 });
  });
  it("keeps every element inside A4 when changing orientation", () => {
    const doc = changeOrientation(initialFlyer("/logo.png"), "portrait");
    expect(flyerDocumentSchema.safeParse(doc).success).toBe(true);
    expect(doc.elements[0].width).toBeCloseTo(1075 / 1123 * 794);
  });
  it("rejects out-of-page elements, duplicate IDs and unsafe images", () => {
    const doc = initialFlyer("/logo.png");
    expect(flyerDocumentSchema.safeParse(doc).success).toBe(true);
    expect(flyerDocumentSchema.safeParse({ ...doc, elements: [...doc.elements, doc.elements[0]] }).success).toBe(false);
    expect(flyerDocumentSchema.safeParse({ ...doc, elements: [newElement("frame", { x: 1120 })] }).success).toBe(false);
    expect(flyerDocumentSchema.safeParse({ ...doc, elements: [newElement("image", { src: "javascript:alert(1)" })] }).success).toBe(false);
  });
  it("reuses template placeholders without copying the previous vehicle", () => {
    const template = "{{název}} – {{rok}} / {{cena}} / {{vlastní}}";
    expect(resolveFlyerText(template, { název: "Town & Country", rok: "2013", cena: "300 000 Kč" })).toBe("Town & Country – 2013 / 300 000 Kč / {{vlastní}}");
    expect(resolveFlyerText(template, { název: "RAM", rok: "2022", cena: "800 000 Kč" })).toContain("RAM – 2022");
  });
  it("uses net price as primary and 21% VAT only for deductible vehicles", () => {
    const fields = vehicleFields({ id: "test", name: "RAM", price_with_vat: 100000, show_vat: true, mileage: 0 } as DbVehicle, "https://example.cz");
    expect(fields.cena.replace(/\s/g, "")).toBe("100000Kč");
    expect(fields.dph.replace(/\s/g, "")).toBe("BezDPH•SDPH121000Kč");
    expect(fields.nájezd).toBe("0 km");
    expect(vehicleFields({ price_with_vat: 100000, show_vat: false } as DbVehicle, "").dph).toBe("");
  });
});
