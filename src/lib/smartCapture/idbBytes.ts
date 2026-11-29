/** Safari (iOS/WebKit) can reject Blob values in IndexedDB; persist raw bytes instead. */
type StoredBytes = { bytes: ArrayBuffer; type: string };
const isBytes = (v: unknown): v is StoredBytes => !!v && typeof v === "object" && Object.prototype.toString.call((v as StoredBytes).bytes) === "[object ArrayBuffer]";
const readBytes = (blob: Blob) => typeof blob.arrayBuffer === "function" ? blob.arrayBuffer() : new Promise<ArrayBuffer>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result as ArrayBuffer); reader.onerror = () => reject(reader.error);
  reader.readAsArrayBuffer(blob);
});
export const toStoredBytes = async (blob: Blob): Promise<StoredBytes> => ({ bytes: await readBytes(blob), type: blob.type || "image/jpeg" });
export const fromStoredBytes = (value: unknown): Blob | undefined =>
  value instanceof Blob ? value : isBytes(value) ? new Blob([value.bytes], { type: value.type }) : undefined;
