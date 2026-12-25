import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import VehicleBrandGlow from "./VehicleBrandGlow";

describe("decorative vehicle brand illumination", () => {
  let intersection: (entries: { isIntersecting: boolean }[]) => void;
  beforeEach(() => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList);
    vi.stubGlobal("IntersectionObserver", class {
      constructor(callback: typeof intersection) { intersection = callback; }
      observe() {} disconnect() {}
    });
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  it("waits for logo loading and restarts on another appearance", () => {
    render(<VehicleBrandGlow name="RAM 1500" />);
    const decoration = screen.getByTestId("vehicle-brand-glow");
    const image = decoration.querySelector("img")!;
    act(() => intersection([{ isIntersecting: true }]));
    expect(image.className).not.toContain("vehicle-brand-glow-playing");
    fireEvent.load(image);
    expect(image.className).toContain("vehicle-brand-glow-playing");
    act(() => intersection([{ isIntersecting: false }]));
    expect(image.className).not.toContain("vehicle-brand-glow-playing");
    act(() => intersection([{ isIntersecting: true }]));
    expect(image.className).toContain("vehicle-brand-glow-playing");
    expect(decoration.getAttribute("aria-hidden")).toBe("true");
    expect(image.src).toMatch(/^https:\/\/chrysler-cz\.lovable\.app\//);
  });
  it("omits unsupported brands", () => {
    render(<VehicleBrandGlow name="Ford Mustang" />);
    expect(screen.queryByTestId("vehicle-brand-glow")).toBeNull();
  });
  it("honours reduced motion without requesting logos", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList);
    render(<VehicleBrandGlow name="Dodge Durango" />);
    expect(screen.queryByTestId("vehicle-brand-glow")).toBeNull();
  });
});