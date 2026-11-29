import type { VinResult } from "./vinCapture";
import { fromStoredBytes, toStoredBytes } from "./idbBytes";

export type LocalVinCapture = { sessionId: string; blob?: Blob; result?: VinResult; skipped?: boolean };

/** Separate store: VIN photographs must never enter the upload/gallery queue. */
async function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("chdp-capture-vin", 1);
    let expired = false;
    const timeout = setTimeout(() => { expired = true; reject(new Error("Úložiště telefonu nereaguje. Zkuste uložení znovu.")); }, 10000);
    request.onupgradeneeded = () => request.result.createObjectStore("vin", { keyPath: "sessionId" });
    request.onsuccess = () => { clearTimeout(timeout); if (expired) request.result.close(); else resolve(request.result); };
    request.onerror = () => { clearTimeout(timeout); reject(request.error); };
  });
}

async function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction("vin", mode);
      const request = run(tx.objectStore("vin"));
      const timeout = setTimeout(() => { try { tx.abort(); } catch { /* Already settled. */ } }, 10000);
      tx.oncomplete = () => { clearTimeout(timeout); resolve(request.result); };
      tx.onabort = tx.onerror = () => { clearTimeout(timeout); reject(tx.error ?? new Error("VIN se neuložilo do telefonu.")); };
    });
  } finally { db.close(); }
}

// Bytes, not Blob: Safari can reject Blob values in IndexedDB.
export const loadLocalVin = async (sessionId: string) => {
  const record = await transaction<LocalVinCapture | undefined>("readonly", store => store.get(sessionId));
  return record ? { ...record, blob: fromStoredBytes(record.blob) } : undefined;
};
export const saveLocalVin = async (record: LocalVinCapture) => {
  const stored = record.blob ? { ...record, blob: await toStoredBytes(record.blob) } : record;
  return transaction("readwrite", store => store.put(stored));
};
export const clearLocalVin = (sessionId: string) => transaction("readwrite", store => store.delete(sessionId));