import { describe, expect, it } from "vitest";
import { fromStoredBytes, toStoredBytes } from "./idbBytes";

describe("IndexedDB photo bytes", () => {
  it("stores a photo as plain bytes and restores the same image", async () => {
    const stored = await toStoredBytes(new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" }));
    expect(stored.bytes).toBeInstanceOf(ArrayBuffer);
    const blob = fromStoredBytes(structuredClone(stored))!;
    expect(blob.type).toBe("image/jpeg");
    expect(blob.size).toBe(3);
  });
  it("still reads photos saved earlier as Blob", () => {
    const old = new Blob(["x"]);
    expect(fromStoredBytes(old)).toBe(old);
    expect(fromStoredBytes(undefined)).toBeUndefined();
  });
});
