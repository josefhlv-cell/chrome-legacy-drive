import { describe, expect, it } from "vitest";
import { buildVehicleLead } from "@/lib/vehicleInquiry";

const vehicle = {
  name: "Chrysler Pacifica 3,6 Limited 2022",
  url: "https://chrysler.cz/vozidla/abc",
  price: "890 000 Kč bez DPH",
  vin: "2C4RC1GG5NR123456",
  inventoryNumber: "1234",
};
const contact = { name: "Jan Novák", email: "jan@example.cz", phone: "+420 603 111 222", message: "" };

describe("buildVehicleLead", () => {
  it("names the viewed vehicle in an inquiry without the visitor typing it", () => {
    const r = buildVehicleLead("inquiry", { ...contact, preferredTime: "sobota dopoledne" }, vehicle);
    if (!r.lead) throw new Error("expected a valid lead");
    expect(r.lead.type).toBe("vehicle-inquiry");
    expect(r.lead.vehicle_model).toBe("Chrysler Pacifica 3,6 Limited 2022 (Ev.č. 1234)");
    expect(r.lead.metadata).toMatchObject({
      "Odkaz na vůz": vehicle.url,
      "Cena vozu": vehicle.price,
      "VIN vozu": vehicle.vin,
      "Preferovaný termín prohlídky": "sobota dopoledne",
    });
  });

  it("requires name, e-mail and phone", () => {
    const r = buildVehicleLead("inquiry", { name: " ", email: "x", phone: "12", message: "", preferredTime: "" }, vehicle);
    expect(r.lead).toBeNull();
    expect(Object.keys(r.errors).sort()).toEqual(["email", "name", "phone"]);
  });

  it("sends a trade-in with the offered car next to the wanted one", () => {
    const r = buildVehicleLead("trade-in", {
      ...contact, ownModel: "Dodge Durango", ownYear: "2015", ownMileage: "185000", ownVin: "", ownCondition: "",
    }, vehicle);
    if (!r.lead) throw new Error("expected a valid lead");
    expect(r.lead.type).toBe("trade-in");
    expect(r.lead.metadata).toMatchObject({
      "Zájem o vůz": "Chrysler Pacifica 3,6 Limited 2022 (Ev.č. 1234)",
      "Protiúčet – vůz": "Dodge Durango",
      "Protiúčet – rok výroby": "2015",
    });
    expect(r.lead.metadata).not.toHaveProperty("Protiúčet – VIN");
  });

  it("rejects a trade-in without the offered car, its year or mileage", () => {
    const r = buildVehicleLead("trade-in", {
      ...contact, ownModel: "", ownYear: "", ownMileage: "-5", ownVin: "", ownCondition: "",
    }, vehicle);
    expect(r.lead).toBeNull();
    expect(Object.keys(r.errors).sort()).toEqual(["ownMileage", "ownModel", "ownYear"]);
  });

  it("does not read an empty mileage as zero kilometres", () => {
    const r = buildVehicleLead("trade-in", {
      ...contact, ownModel: "Dodge Durango", ownYear: "2015", ownMileage: "", ownVin: "", ownCondition: "",
    }, vehicle);
    expect(r.lead).toBeNull();
    expect(Object.keys(r.errors)).toEqual(["ownMileage"]);
  });

  it("accepts mileage typed with spaces", () => {
    const r = buildVehicleLead("trade-in", {
      ...contact, ownModel: "Dodge Durango", ownYear: "2015", ownMileage: "185 000", ownVin: "", ownCondition: "",
    }, vehicle);
    if (!r.lead) throw new Error("expected a valid lead");
    expect((r.lead.metadata as Record<string, string>)["Protiúčet – nájezd"]).toMatch(/^185\s000 km$/);
  });

  it("rejects over-long text instead of saving it", () => {
    const r = buildVehicleLead("inquiry", { ...contact, message: "x".repeat(1001), preferredTime: "" }, vehicle);
    expect(r.lead).toBeNull();
    expect(Object.keys(r.errors)).toEqual(["message"]);
  });
});
