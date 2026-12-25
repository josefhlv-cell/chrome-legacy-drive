import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnimatedBackground from "./AnimatedBackground";

describe("decorative background playback", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", class {
      observe() {} disconnect() {}
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it("does not load animation when reduced motion is requested", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList);
    render(<AnimatedBackground src="/clip.mp4" testId="video" />);
    expect(screen.queryByTestId("video")).toBeNull();
  });
  it("does not load video for search and performance bots", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Chrome-Lighthouse");
    render(<AnimatedBackground src="/clip.mp4" testId="video" />);
    expect(screen.queryByTestId("video")).toBeNull();
  });
  it("uses silent inline playback without repeating the ignition sequence", () => {
    render(<AnimatedBackground src="/clip.mp4" testId="video" />);
    const video = screen.getByTestId("video") as HTMLVideoElement;
    expect(video.muted).toBe(true);
    expect(video.playsInline).toBe(true);
    expect(video.loop).toBe(false);
  });
  it("applies faster playback and the unlit poster before playback", () => {
    render(<AnimatedBackground src="/clip.mp4" poster="/lights-off.webp" playbackRate={1.3} testId="video" />);
    const video = screen.getByTestId("video") as HTMLVideoElement;
    expect(video.playbackRate).toBe(1.3);
    expect(video.getAttribute("poster")).toBe("/lights-off.webp");
  });
});