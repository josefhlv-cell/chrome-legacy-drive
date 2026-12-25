import { expect, it } from "vitest";
import { absoluteAssetUrl } from "./assetUrl";

it("loads hosted media from the asset host even on chrysler.cz", () => {
  expect(absoluteAssetUrl("/__l5e/assets-v1/id/clip.mp4"))
    .toBe("https://chrysler-cz.lovable.app/__l5e/assets-v1/id/clip.mp4");
  expect(absoluteAssetUrl("https://example.com/a.jpg")).toBe("https://example.com/a.jpg");
});
