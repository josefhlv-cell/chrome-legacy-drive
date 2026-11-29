const RELOAD_KEY = "module-load-recovery-at";
const RELOAD_COOLDOWN_MS = 60_000;

export function isModuleLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module|Loading chunk .+ failed/i.test(message);
}

/** Claim before reloading; inaccessible storage must never create a reload loop. */
export function claimModuleReload(storage: Pick<Storage, "getItem" | "setItem">, now: number): boolean {
  try {
    const previous = storage.getItem(RELOAD_KEY);
    const timestamp = previous === null ? NaN : Number(previous);
    if (Number.isFinite(timestamp) && now - timestamp < RELOAD_COOLDOWN_MS) return false;
    storage.setItem(RELOAD_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}