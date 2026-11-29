import { describe, expect, it, vi } from "vitest";
import { FINAL_VIN_INDEX, galleryPhotos, latestSessionVinPrefill, needsFinalVin, processFinalVin, type VinResult } from "./vinCapture";
import { SHOT_SEQUENCE } from "./types";
import { advanceProgress } from "./workflow";

const vin = "2C4RC1BG8HR123456";
const readMetadata = { vin_capture: { status: "read", completed_at: "2026-11-29T14:20:00Z" } };

describe("20 gallery photos followed by separate VIN", () => {
  it("keeps exactly 20 gallery slots and makes slot 20 optional", () => {
    expect(SHOT_SEQUENCE).toHaveLength(20);
    expect(SHOT_SEQUENCE[19].type).toBe("volitelna");
    expect(FINAL_VIN_INDEX).toBe(20);
    expect(SHOT_SEQUENCE.some(step => step.category === "vin")).toBe(false);
  });
  it("offers final VIN only after all 20 steps have been accepted or skipped", () => {
    expect(needsFinalVin(19, {})).toBe(false);
    const progress = advanceProgress({ skipped_steps: [], next_step: 19 }, 19, true);
    expect(progress.next_step).toBe(20);
    expect(needsFinalVin(progress.next_step, {})).toBe(true);
  });
  it("allows finishing after explicit VIN skip", () => {
    expect(needsFinalVin(20, { vin_capture: { status: "skipped", completed_at: "2026-11-29" } })).toBe(false);
    expect(needsFinalVin(20, readMetadata)).toBe(false);
  });
  it("rejects legacy and new VIN photos at the gallery boundary but retains optional photos", () => {
    const photos = [{ shot_type: "volitelna", id: "20" }, { shot_type: "vin-za-oknem", id: "vin" }, { shot_type: "vin-stitek", id: "legacy" }];
    expect(galleryPhotos(photos)).toEqual([{ shot_type: "volitelna", id: "20" }]);
  });
});

describe("latest session VIN prefill", () => {
  it("fills available technical data, including engine, without inventing mileage or price", () => {
    const result = latestSessionVinPrefill({ vin, metadata: readMetadata,
      decoded_data: { make: "Chrysler", model: "Town & Country", name: "Chrysler Town & Country", year: 2013, engine: "3.6L 6cyl", fuel: "Benzín" } });
    expect(result).toMatchObject({ vin, brand: "Chrysler", model: "Town & Country", year: 2013, engine: "3.6L 6cyl" });
    expect(result.price).toBeUndefined();
    expect(result.mileage).toBeUndefined();
  });
  it("does not prefill anything when the latest session skipped VIN, even with stale decoded data", () => {
    expect(latestSessionVinPrefill({ vin, decoded_data: { make: "Chrysler", year: 2013 },
      metadata: { vin_capture: { status: "skipped", completed_at: "2026-11-29" } } })).toEqual({});
  });
  it("does not reuse older session data when the last session has no completed VIN step", () => {
    expect(latestSessionVinPrefill({ vin, decoded_data: { make: "Chrysler" }, metadata: {} })).toEqual({});
    expect(latestSessionVinPrefill(null)).toEqual({});
  });
  it("rejects an invalid final VIN rather than identifying the wrong vehicle", () => {
    expect(latestSessionVinPrefill({ vin: "123", metadata: readMetadata })).toEqual({});
  });
});

describe("final VIN processing and retry protection", () => {
  it("checkpoints OCR before decoding and persists the final result", async () => {
    const events: string[] = [];
    const result = await processFinalVin(new Blob(["vin-only"]), {
      read: async () => { events.push("ocr"); return { vin, confidence: 90 }; },
      decode: async value => { expect(value).toBe(vin); events.push("decode"); return { year: 2013 }; },
      checkpoint: async result => { events.push(result.decodedComplete ? "complete" : "ocr-saved"); },
    });
    expect(events).toEqual(["ocr", "ocr-saved", "decode", "complete"]);
    expect(result).toMatchObject({ vin, decoded: { year: 2013 }, decodedComplete: true });
  });
  it("does not decode unreadable VIN", async () => {
    const decode = vi.fn();
    await expect(processFinalVin(new Blob(), { read: async () => ({ vin: "", confidence: 0 }), decode, checkpoint: vi.fn() })).rejects.toThrow();
    expect(decode).not.toHaveBeenCalled();
  });
  it("does not make any model calls when retrying a completed result, even with no decoded fields", async () => {
    const read = vi.fn(), decode = vi.fn();
    await processFinalVin(new Blob(), { read, decode, checkpoint: vi.fn() }, { vin, decoded: {}, decodedComplete: true });
    expect(read).not.toHaveBeenCalled(); expect(decode).not.toHaveBeenCalled();
  });
  it("reuses the saved OCR result after a decoding failure", async () => {
    let saved: VinResult | undefined;
    const read = vi.fn(async () => ({ vin, confidence: 90 }));
    await expect(processFinalVin(new Blob(), { read, decode: async () => { throw new Error("offline"); }, checkpoint: async result => { saved = result; } })).rejects.toThrow("offline");
    await processFinalVin(new Blob(), { read, decode: async () => ({ year: 2013 }), checkpoint: vi.fn() }, saved);
    expect(read).toHaveBeenCalledTimes(1);
  });
});