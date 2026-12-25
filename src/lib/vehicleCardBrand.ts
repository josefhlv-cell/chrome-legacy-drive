export type VehicleCardBrand = "chrysler" | "dodge" | "ram" | "lancia";

/** Only match the leading brand, not another brand mentioned in a description. */
export function vehicleCardBrand(name: string): VehicleCardBrand | null {
  const match = name.trim().match(/^(chrysler|dodge|ram|lancia)(?=$|[\s\-])/i);
  return match ? match[1].toLowerCase() as VehicleCardBrand : null;
}