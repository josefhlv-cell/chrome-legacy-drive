import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useHomeCovered, useHomeOverlay } from "./homeOverlay";

it("keeps the hero waiting until both the intro and the app window are closed", () => {
  const covered = renderHook(() => useHomeCovered());
  expect(covered.result.current).toBe(false);
  const intro = renderHook(({ open }) => useHomeOverlay("intro", open), { initialProps: { open: true } });
  const app = renderHook(({ open }) => useHomeOverlay("app", open), { initialProps: { open: true } });
  expect(covered.result.current).toBe(true);
  act(() => intro.rerender({ open: false }));
  expect(covered.result.current).toBe(true);
  act(() => app.unmount());
  expect(covered.result.current).toBe(false);
});
