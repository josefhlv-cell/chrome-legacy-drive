/**
 * Host that actually serves `/__l5e/assets-v1/...`. The site also runs on
 * chrysler.cz (separate hosting), where that relative path returns 404.
 * The CDN sends `Access-Control-Allow-Origin: *` and supports byte ranges.
 */
const ASSET_CDN_ORIGIN = "https://chrysler-cz.lovable.app";

/** Makes internal asset paths absolute; leaves external URLs untouched. */
export const absoluteAssetUrl = (url: string): string =>
  url.startsWith("/__l5e/") ? `${ASSET_CDN_ORIGIN}${url}` : url;
