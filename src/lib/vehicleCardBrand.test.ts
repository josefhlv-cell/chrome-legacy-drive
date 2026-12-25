import { describe, expect, it } from "vitest";
import { vehicleCardBrand } from "./vehicleCardBrand";

describe("owner-selected card logos", () => {
  it.each([
    ["Chrysler Town & Country", "chrysler"],
    ["Dodge Durango", "dodge"],
    [" RAM 1500 Laramie", "ram"],
    ["lancia Flavia", "lancia"],
  ])("selects the logo for %s", (name, brand) => {
    expect(vehicleCardBrand(name)).toBe(brand);
  });
  it.each(["Ford RAM package", "Rambler", "", "Unknown"])('omits an unsupported brand: %s', (name) => {
    expect(vehicleCardBrand(name)).toBeNull();
  });
});