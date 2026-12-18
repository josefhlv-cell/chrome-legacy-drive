import { describe, expect, it } from "vitest";
import { buildSrcSet, optimizeImage } from "@/lib/imageOptimizer";
import { galleryImageSources, neighbourIndexes } from "@/lib/vehicleGalleryImages";

const stored = "https://x.supabase.co/storage/v1/object/public/vehicles/a/01.jpg";

describe("gallery image sources", () => {
  it("serves a 200 px thumbnail and a 1280 px page photo instead of the upload", () => {
    const s = galleryImageSources(stored);
    expect(s.thumb).toContain("/storage/v1/render/image/public/vehicles/a/01.jpg?");
    expect(new URL(s.thumb).searchParams.get("width")).toBe("200");
    expect(new URL(s.main).searchParams.get("width")).toBe("1280");
    expect(s.mainSrcSet).toContain(" 640w");
    expect(s.original).toBe(stored);
  });

  it("falls back to the uploaded file everywhere when resizing failed", () => {
    const s = galleryImageSources(stored, true);
    expect([s.thumb, s.main, s.lightbox]).toEqual([stored, stored, stored]);
    expect(s.mainSrcSet).toBeUndefined();
  });

  it("leaves photos hosted elsewhere untouched", () => {
    const external = "https://old.example.cz/foto/1.jpg";
    expect(galleryImageSources(external).thumb).toBe(external);
  });

  it("keeps a cache-busting query as a parameter instead of a second question mark", () => {
    const url = optimizeImage(`${stored}?v=7`, "thumb");
    expect(url.split("?")).toHaveLength(2);
    expect(new URL(url).searchParams.get("v")).toBe("7");
    expect(buildSrcSet(`${stored}?v=7`, [400]).split("?")).toHaveLength(2);
  });
});

describe("neighbourIndexes", () => {
  it("preloads only the next and previous photo, wrapping at the ends", () => {
    expect(neighbourIndexes(0, 20)).toEqual([1, 19]);
    expect(neighbourIndexes(19, 20)).toEqual([0, 18]);
    expect(neighbourIndexes(0, 2)).toEqual([1]);
    expect(neighbourIndexes(0, 1)).toEqual([]);
  });
});
