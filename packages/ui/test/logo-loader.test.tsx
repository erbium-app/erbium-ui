import { render } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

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
