import { describe, expect, it } from "vitest";
import { shouldShowCompareBar } from "./CompareBar";

describe("comparison bar visibility", () => {
  it("remains visible after selecting the first vehicle on its detail", () => {
    expect(shouldShowCompareBar(true, 1, "/vozidla/selected-car")).toBe(true);
  });
  it("remains visible for two through four vehicles", () => {
    for (const count of [2, 3, 4]) expect(shouldShowCompareBar(true, count, "/vozidla")).toBe(true);
  });
  it("hides with no selection", () => {
    expect(shouldShowCompareBar(true, 0, "/vozidla")).toBe(false);
  });
  it("respects the disabled feature", () => {
    expect(shouldShowCompareBar(false, 1, "/vozidla")).toBe(false);
  });
  it("does not duplicate controls on the comparison page", () => {
    expect(shouldShowCompareBar(true, 1, "/porovnani-vozidel")).toBe(false);
  });
});