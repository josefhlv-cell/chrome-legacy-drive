import { buildSrcSet, optimizeImage } from "@/lib/imageOptimizer";

/** Widths offered for the large photo on the vehicle detail page. */
export const GALLERY_MAIN_WIDTHS = [640, 960, 1280];
/** The detail page is one column below 1024 px and two columns above. */
export const GALLERY_MAIN_SIZES = "(max-width: 1023px) 100vw, 50vw";

export type GalleryImageSources = {
  /** Uploaded file in full resolution; only the zoomed lightbox needs it. */
  original: string;
  /** 200 px strip thumbnail. */
  thumb: string;
  /** Large photo on the page. */
  main: string;
  mainSrcSet: string | undefined;
  /** First lightbox image, before the visitor zooms in. */
  lightbox: string;
};

/**
 * Addresses of one gallery photo for each place it is shown. With
 * `useOriginals` (the resized version failed to load) every slot falls back
 * to the uploaded file, so a photo is never missing.
 */
export function galleryImageSources(url: string, useOriginals = false): GalleryImageSources {
  if (useOriginals) {
    return { original: url, thumb: url, main: url, mainSrcSet: undefined, lightbox: url };
  }
  return {
    original: url,
    thumb: optimizeImage(url, "thumb"),
    main: optimizeImage(url, "detail"),
    mainSrcSet: buildSrcSet(url, GALLERY_MAIN_WIDTHS, 75) || undefined,
    lightbox: optimizeImage(url, "hero"),
  };
}

/** Photos worth loading ahead of the visitor: the next and the previous one. */
export function neighbourIndexes(index: number, count: number): number[] {
  if (count < 2) return [];
  const next = (index + 1) % count;
  const prev = (index - 1 + count) % count;
  return next === prev ? [next] : [next, prev];
}
