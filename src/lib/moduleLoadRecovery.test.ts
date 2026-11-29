import { describe, expect, it } from "vitest";
import { claimModuleReload, isModuleLoadError } from "./moduleLoadRecovery";

describe("module load recovery", () => {
  it("recognizes Safari and Chromium module failures, not application errors", () => {
    expect(isModuleLoadError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isModuleLoadError(new TypeError("Failed to fetch dynamically imported module: /assets/page.js"))).toBe(true);
    expect(isModuleLoadError(new Error("Cannot read properties of undefined"))).toBe(false);
  });
  it("allows one reload and blocks another for 60 seconds across remounts", () => {
    const values = new Map<string, string>();
    const storage = { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
    expect(claimModuleReload(storage, 100_000)).toBe(true);
    expect(claimModuleReload(storage, 159_999)).toBe(false);
    expect(claimModuleReload(storage, 160_000)).toBe(true);
  });
  it("does not reload when storage is unavailable", () => {
    const storage = { getItem: () => { throw new Error("Storage blocked"); }, setItem: () => {} };
    expect(claimModuleReload(storage, 100_000)).toBe(false);
  });
});