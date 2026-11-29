import type { VinResult } from "./vinCapture";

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

export const loadLocalVin = (sessionId: string) => transaction<LocalVinCapture | undefined>("readonly", store => store.get(sessionId));
export const saveLocalVin = (record: LocalVinCapture) => transaction("readwrite", store => store.put(record));
export const clearLocalVin = (sessionId: string) => transaction("readwrite", store => store.delete(sessionId));