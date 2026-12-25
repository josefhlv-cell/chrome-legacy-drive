import { useEffect, useSyncExternalStore } from "react";

/** Full-screen homepage layers (intro video, app window) that hide the hero. */
const openOverlays = new Set<string>();
const listeners = new Set<() => void>();

const set = (name: string, open: boolean) => {
  if (open) openOverlays.add(name); else openOverlays.delete(name);
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Called by an overlay; unmounting always releases the hero. */
export function useHomeOverlay(name: string, open: boolean) {
  useEffect(() => {
    if (!open) return;
    set(name, true);
    return () => set(name, false);
  }, [name, open]);
}

/** True while any overlay covers the hero, so its animation can wait. */
export const useHomeCovered = () => useSyncExternalStore(subscribe, () => openOverlays.size > 0, () => false);
