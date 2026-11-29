import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { buildSessionZip } from "./export";

describe("VIN ZIP exclusion", () => {
  it("does not include any VIN file in original, listing or web folders", async () => {
    const blob = await buildSessionZip([
      { shotType: "volitelna", index: 19, originalBlob: new Blob(["optional-photo"]) },
      { shotType: "vin-za-oknem", index: 20, originalBlob: new Blob(["private-vin-photo"]) },
      { shotType: "vin-stitek", index: 21, originalBlob: new Blob(["legacy-vin-photo"]) },
    ], { brand: "Chrysler", model: "TownCountry" });
    const zip = await JSZip.loadAsync(blob);
    const files = Object.values(zip.files).filter(file => !file.dir);
    expect(files.filter(file => file.name.endsWith(".jpg"))).toHaveLength(3);
    for (const file of files.filter(file => file.name.endsWith(".jpg"))) {
      expect(await file.async("string")).toBe("optional-photo");
    }
  });
});