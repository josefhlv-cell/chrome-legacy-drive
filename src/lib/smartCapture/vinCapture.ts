import { captureImportMeta, isVinShot, vinFromOcr } from "./captureMath";
import type { CaptureImportMeta } from "./captureMath";
import { SHOT_SEQUENCE } from "./types";

export const FINAL_VIN_INDEX = SHOT_SEQUENCE.length;
export type VinResult = { vin: string; decoded: Record<string, unknown>; decodedComplete?: boolean };
export type VinCaptureState = { status: "read" | "skipped"; completed_at: string };

export function vinCaptureState(metadata: unknown): VinCaptureState | null {
  if (!metadata || typeof metadata !== "object") return null;
  const state = (metadata as Record<string, unknown>).vin_capture;
  if (!state || typeof state !== "object") return null;
  const value = state as Record<string, unknown>;
  if ((value.status !== "read" && value.status !== "skipped") || typeof value.completed_at !== "string") return null;
  return { status: value.status, completed_at: value.completed_at };
}

export function needsFinalVin(nextStep: number, metadata: unknown): boolean {
  return nextStep >= FINAL_VIN_INDEX && !vinCaptureState(metadata);
}

export function galleryPhotos<T extends { shot_type: string }>(photos: readonly T[]): T[] {
  return photos.filter(photo => !isVinShot(photo.shot_type));
}

/** Never select an older successful VIN when the latest session was skipped. */
export function latestSessionVinPrefill(session: {
  vin?: string; decoded_data?: unknown; metadata?: unknown;
} | null | undefined): CaptureImportMeta & { name?: string; engine?: string; typicalEquipment?: string } {
  if (!session || vinCaptureState(session.metadata)?.status !== "read") return {};
  const vin = vinFromOcr({ vin: session.vin });
  if (!vin) return {};
  const decoded = session.decoded_data && typeof session.decoded_data === "object" && !Array.isArray(session.decoded_data)
    ? session.decoded_data as Record<string, unknown> : {};
  const optionalText = (v: unknown) => typeof v === "string" && v.trim() ? v.trim() : undefined;
  return {
    ...captureImportMeta({}, decoded, vin),
    name: optionalText(decoded.name), engine: optionalText(decoded.engine),
    typicalEquipment: optionalText(decoded.typicalEquipment),
  };
}

/** Dependency injection lets tests verify the paid-call boundary without contacting AI. */
export async function processFinalVin(blob: Blob, deps: {
  read: (blob: Blob) => Promise<{ vin?: string; confidence?: number }>;
  decode: (vin: string) => Promise<Record<string, unknown>>;
  checkpoint: (result: VinResult) => Promise<void>;
}, checkpoint?: VinResult): Promise<VinResult> {
  const vin = checkpoint?.vin || vinFromOcr(await deps.read(blob));
  if (!vin) throw new Error("VIN se nepodařilo přečíst. Vyfoťte ho znovu nebo přeskočte.");
  // Save the OCR result before decoding; a decode retry must not repeat OCR.
  if (!checkpoint) await deps.checkpoint({ vin, decoded: {} });
  const decoded = checkpoint?.decodedComplete ? checkpoint.decoded : await deps.decode(vin);
  const result = { vin, decoded, decodedComplete: true };
  await deps.checkpoint(result);
  return result;
}