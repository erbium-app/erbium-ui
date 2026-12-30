import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import {
  Meter,
  MeterLabel,
  MeterRing,
  MeterSegments,
  MeterValue,
} from "#components/meter";

describe(MeterRing, () => {
  it("uses the linear track thickness independently of ring size", () => {
    const { container } = render(<MeterRing value={50} className="size-36" />);
    const ring = container.querySelector("svg");

    expect(ring?.getAttribute("stroke-width")).toBe("var(--track-thickness)");
    expect(
      container
        .querySelector('[data-slot="meter-ring-indicator"]')
        ?.getAttribute("stroke-linecap")
    ).toBe("round");
    expect(ring?.hasAttribute("viewBox")).toBe(false);
  });

  it("scales a standalone measurement and keeps the stroke inside the view box", () => {
    const { container } = render(
      <MeterRing value={128} max={200} thickness={8} />
    );

    const indicator = container.querySelector(
      '[data-slot="meter-ring-indicator"]'
    );

    expect(indicator?.getAttribute("r")).toBe("calc((100% - 8%) / 2)");
    expect(indicator?.getAttribute("stroke-dashoffset")).toBe("36");
  });

  it.each([
    [Number.NaN, 100],
    [-1, 100],
    [0, 100],
    [41, 59],
    [100, 0],
    [130, 0],
  ])("draws %i percent within one turn", (value, offset) => {
    const { container } = render(<MeterRing value={value} />);
    const ring = container.querySelector('[data-slot="meter-ring"]');

    expect(ring?.getAttribute("aria-hidden")).toBe("true");
    expect(
      ring
        ?.querySelector("[stroke-dashoffset]")
        ?.getAttribute("stroke-dashoffset")
    ).toBe(String(offset));
  });
});

const gauge = (value: number) => (
  <Meter min={-20} max={60} value={value} locale="en-US">
    <MeterLabel>Temperature</MeterLabel>
    <MeterRing />
    <MeterValue />
  </Meter>
);

describe(Meter, () => {
  it("keeps the ring, visible value and accessible measurement in sync", () => {
    const { rerender } = render(gauge(10));
    const meter = screen.getByRole("meter", { name: "Temperature" });
    const indicator = meter.querySelector('[data-slot="meter-ring-indicator"]');

    expect(meter).toMatchObject({ ariaValueNow: "10", ariaValueText: "38%" });
    expect(meter.textContent).toContain("38%");
    expect(indicator?.getAttribute("stroke-dashoffset")).toBe("62.5");

    rerender(gauge(90));

    expect(meter).toMatchObject({ ariaValueNow: "60", ariaValueText: "100%" });
    expect(indicator?.getAttribute("stroke-dashoffset")).toBe("0");
  });

  it.each([
    [5, 5],
    [10, 0],
    [0, Number.POSITIVE_INFINITY],
  ])("handles invalid bounds %i to %i", (min, max) => {
    render(
      <Meter value={5} min={min} max={max} aria-label="Quota">
        <MeterRing />
      </Meter>
    );
    const meter = screen.getByRole("meter");

    expect(meter.ariaValueNow).toBe("0");
    expect(meter.ariaValueMax).toBe("100");
    expect(
      meter
        .querySelector("circle:last-child")
        ?.getAttribute("stroke-dashoffset")
    ).toBe("100");
  });
});

/** Which parts of the meter are filled, in order. */
const filled = () =>
  [
    ...screen
      .getByRole("meter")
      .querySelectorAll<HTMLElement>('[data-slot="meter-segment"]'),
  ].map((segment) => Object.hasOwn(segment.dataset, "filled"));

const strength = (value: number) => (
  <Meter
    value={value}
    max={4}
    variant={value < 2 ? "error" : "success"}
    aria-label="Password strength"
  >
    <MeterSegments count={4} />
  </Meter>
);

describe(MeterSegments, () => {
  it("fills the parts the value has entered", () => {
    const { rerender } = render(strength(0));

    expect(filled()).toStrictEqual([false, false, false, false]);

    rerender(strength(1));

    expect(filled()).toStrictEqual([true, false, false, false]);

    rerender(strength(2.5));

    expect(filled()).toStrictEqual([true, true, true, false]);

    rerender(strength(4));

    expect(filled()).toStrictEqual([true, true, true, true]);
  });

  it("gives the meter's variant to its parts", () => {
    render(strength(1));

    expect(screen.getByRole("meter").dataset).toMatchObject({
      variant: "error",
    });
  });
});
