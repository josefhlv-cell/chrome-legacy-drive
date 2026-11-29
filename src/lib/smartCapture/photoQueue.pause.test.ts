import { afterEach, describe, expect, it, vi } from "vitest";

const normalize = vi.fn(async (blob: Blob) => ({ blob, width: 1, height: 1 }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { storage: { from: () => ({ upload: async () => ({ error: new Error("stop") }), getPublicUrl: () => ({ data: { publicUrl: "" } }) }) } } }));
vi.mock("./imageProcessing", () => ({ processImage: vi.fn() }));
vi.mock("./uploadImage", () => ({ normalizeUploadImage: (b: Blob) => normalize(b) }));
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); normalize.mockClear(); });

describe("queue pause while shooting or reviewing", () => {
  it("does no image work while paused and resumes afterwards", async () => {
    const tx = () => { const t = { objectStore: () => ({ put: () => queueMicrotask(() => t.oncomplete()), delete: () => queueMicrotask(() => t.oncomplete()) }), oncomplete: () => {}, onerror: () => {}, onabort: () => {} }; return t; };
    const request = { result: { transaction: tx }, onsuccess: () => {} };
    vi.stubGlobal("indexedDB", { open: () => { queueMicrotask(() => request.onsuccess()); return request; } });
    vi.stubGlobal("URL", { createObjectURL: () => "blob:x", revokeObjectURL: vi.fn() });
    const queue = await import("./photoQueue");
    queue.setQueuePaused(true);
    await queue.enqueuePhoto({ sessionId: "s", blob: new Blob(["p"]), shotType: "prava-predni", shotIndex: 0, autoProcess: false, aiEnabled: false, progress: { next_step: 1, skipped_steps: [] } });
    await new Promise(r => setTimeout(r, 20));
    expect(normalize).not.toHaveBeenCalled();
    queue.setQueuePaused(false);
    await vi.waitFor(() => expect(normalize).toHaveBeenCalledTimes(1));
  });
});
