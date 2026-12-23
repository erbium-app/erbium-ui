import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { LogoLoader } from "#components/logo-loader";

/** Names of the layers that are drawn. */
const drawn = (container: HTMLElement) => {
  const names = new Set<string>();

  for (const polygon of container.querySelectorAll<SVGPolygonElement>(
    "[data-layer]"
  )) {
    if (polygon.getAttribute("points") !== "") {
      names.add(polygon.dataset.layer ?? "");
    }
  }

  return [...names];
};

describe(LogoLoader, () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(["loading", "resolving"])(
    "settles once when reduced motion starts while %s",
    (phase) => {
      const media = window.matchMedia("all");
      vi.spyOn(window, "matchMedia").mockReturnValue(media);
      const onResolved = vi.fn<() => void>();

      const { container, rerender } = render(
        <LogoLoader loading onResolved={onResolved} />
      );

      const loaded = <LogoLoader onResolved={onResolved} />;

      if (phase === "resolving") {
        rerender(loaded);
      }

      expect(onResolved).not.toHaveBeenCalled();

      act(() => {
        Object.assign(media, { matches: true });
        media.dispatchEvent(new Event("change"));
      });

      expect(drawn(container)).toContain("loop-floor");

      expect(onResolved).toHaveBeenCalledTimes(phase === "loading" ? 0 : 1);

      rerender(loaded);

      expect(onResolved).toHaveBeenCalledOnce();
    }
  );

  it("opens as one flat slab when it mounts loading", () => {
    const { container } = render(<LogoLoader loading />);

    expect(drawn(container)).toStrictEqual(["slab"]);
  });

  it("rests on the logo and draws nothing of the rise", () => {
    const { container } = render(<LogoLoader />);
    const layers = drawn(container);

    expect(layers).toContain("loop-floor");
    expect(layers).toContain("loop-tread-high");
    expect(layers).toContain("shadow");
    expect(layers.some((name) => name.startsWith("rise"))).toBeFalsy();
    expect(layers).not.toContain("slab");
  });

  it("parts the slab into the rising steps", async () => {
    const { container } = render(<LogoLoader loading />);

    await expect
      .poll(() => drawn(container), { timeout: 2000 })
      .toContain("rise-tread-high");
    expect(drawn(container)).not.toContain("slab");
  });
});
