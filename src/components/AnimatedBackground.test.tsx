import { cleanup, render, screen, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnimatedBackground from "./AnimatedBackground";

describe("decorative background playback", () => {
  beforeEach(() => {
    vi.stubGlobal("IntersectionObserver", class {
      observe() {} disconnect() {}
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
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
    render(<AnimatedBackground src="/clip.mp4" poster="/lights-off.webp" playbackRate={1.7} testId="video" />);
    const video = screen.getByTestId("video") as HTMLVideoElement;
    expect(video.playbackRate).toBe(1.7);
    expect(video.getAttribute("poster")).toBe("/lights-off.webp");
  });
  it("preloads a closed menu without playing, then skips the idle opening", () => {
    const view = render(<AnimatedBackground src="/clip.mp4" active={false} startTime={0.7} playbackRate={3} testId="video" />);
    const video = screen.getByTestId("video") as HTMLVideoElement;
    expect(video.preload).toBe("auto");
    expect(video.play).not.toHaveBeenCalled();
    Object.defineProperty(video, "readyState", { value: 2 });
    view.rerender(<AnimatedBackground src="/clip.mp4" active startTime={0.7} playbackRate={3} testId="video" />);
    expect(video.currentTime).toBe(0.7);
    expect(video.playbackRate).toBe(3);
    expect(video.play).toHaveBeenCalled();
  });
  it("restarts a completed background on every restored visit for the same user", () => {
    render(<AnimatedBackground src="/clip.mp4" startTime={0.5} testId="video" />);
    const video = screen.getByTestId("video") as HTMLVideoElement;
    for (let visit = 0; visit < 3; visit++) {
      video.currentTime = 6;
      act(() => { window.dispatchEvent(new Event("pageshow")); });
      expect(video.currentTime).toBe(0.5);
    }
  });
});