import { describe, it, expect } from "vitest";
import { changeOrientation, constrainElement, initialFlyer, newElement, flyerDocumentSchema, resolveFlyerText, vehicleFields, flyerTextOverflows } from "./flyerEditor";
import type { DbVehicle } from "@/hooks/useVehicles";
describe("editable flyer rules", () => {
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
