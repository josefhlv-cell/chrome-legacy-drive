import "fake-indexeddb/auto";
import { Blob as NativeBlob } from "node:buffer";
import { describe, expect, it } from "vitest";
import { clearLocalVin, loadLocalVin, saveLocalVin } from "./vinCaptureStore";

describe("separate durable VIN storage", () => {
  it("keeps VIN bytes and OCR result across reads without entering the photo queue", async () => {
    const blob = new NativeBlob(["vin-photo"]) as unknown as Blob;
    await saveLocalVin({ sessionId: "vin-test", blob, result: { vin: "2C4RC1BG8HR123456", decoded: {} } });
    const restored = await loadLocalVin("vin-test");
    expect(restored?.blob?.size).toBe(9);
    expect(restored?.result?.vin).toBe("2C4RC1BG8HR123456");
    expect(await loadLocalVin("other-session")).toBeUndefined();
  });
  it("replaces an unfinished photograph with durable skip, without retaining the photograph", async () => {
    await saveLocalVin({ sessionId: "skip-test", blob: new NativeBlob(["vin"]) as unknown as Blob });
    await saveLocalVin({ sessionId: "skip-test", skipped: true });
    expect(await loadLocalVin("skip-test")).toEqual({ sessionId: "skip-test", skipped: true });
  });
  it("removes local VIN after remote completion", async () => {
    await saveLocalVin({ sessionId: "complete-test", skipped: true });
    await clearLocalVin("complete-test");
    expect(await loadLocalVin("complete-test")).toBeUndefined();
  });
});