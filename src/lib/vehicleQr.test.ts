import { describe, expect, it } from "vitest";
import { vehicleQrUrl } from "./vehicleQr";
describe("vehicle QR destination", () => {
  it("links each vehicle to its public detail", () => {
    expect(vehicleQrUrl("car-a")).toBe("https://chrysler-cz.lovable.app/vozidla/car-a");
    expect(vehicleQrUrl("car-b")).toBe("https://chrysler-cz.lovable.app/vozidla/car-b");
  });
  it("keeps IDs in one path segment", () => {
    expect(vehicleQrUrl("a/b?next=x")).toBe("https://chrysler-cz.lovable.app/vozidla/a%2Fb%3Fnext%3Dx");
  });
});
