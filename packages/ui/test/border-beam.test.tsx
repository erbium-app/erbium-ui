import { readFileSync } from "node:fs";
import path from "node:path";

import { act, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vite-plus/test";

import { BorderBeam } from "#components/border-beam";
import type { BorderBeamProps } from "#components/border-beam";
import type { CSSVariableStyle } from "#lib/utils";

const stylesheet = readFileSync(
  path.join(import.meta.dirname, "..", "src", "styles", "border-beam.css"),
  "utf-8"
);

/** The rules inside the first block that opens with `prelude`. */
const block = (prelude: string) => {
  const start = stylesheet.indexOf(prelude);
  let depth = 0;

  for (
    let index = stylesheet.indexOf("{", start);
    index < stylesheet.length;
    index += 1
  ) {
    if (stylesheet[index] === "{") {
      depth += 1;
    } else if (stylesheet[index] === "}") {
      depth -= 1;

      if (depth === 0) {
        return stylesheet.slice(start, index);
      }
    }
  }

  return "";
};

const slower: CSSVariableStyle = { "--border-beam-duration": "3s" };

const Host = (props: BorderBeamProps) => (
  <button type="button" className="relative" data-host="">
    Save
    <BorderBeam {...props} />
  </button>
);

const beamOf = (container: HTMLElement) => {
  const beam = container.querySelector<HTMLElement>("[data-slot=border-beam]");

  if (!beam) {
    throw new Error("The beam did not render.");
  }

  return beam;
};

const trailsOf = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>("[data-slot=border-beam-trail]"),
];

const overlaps = (first: HTMLElement[], second: HTMLElement[]) =>
  first.some((trail) => second.includes(trail));

describe(BorderBeam, () => {
  // The host's border comes from a stylesheet, as a surface's would.
  const hostStyles = document.createElement("style");

  beforeAll(() => {
    hostStyles.textContent = "[data-host] { border: 1px solid transparent; }";
    document.head.append(hostStyles);
  });

  afterAll(() => {
    hostStyles.remove();
  });

  it("leaves the host's accessible name and role alone", () => {
    render(<Host />);

    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  it("is a decorative layer with nothing to read or focus", () => {
    const beam = beamOf(render(<Host />).container);

    expect([
      beam.getAttribute("aria-hidden"),
      beam.getAttribute("role"),
      beam.textContent,
      beam.querySelector("[tabindex], button, a, input"),
      beam.hasAttribute("skullet-ignore"),
    ]).toStrictEqual(["true", null, "", null, true]);
  });

  it("runs one twin sweep by default and one trail for an orbit", () => {
    const { container, rerender } = render(<Host />);

    expect(beamOf(container).dataset).toMatchObject({
      effect: "sweep",
      playback: "once",
    });
    expect(
      trailsOf(container).map((trail) => trail.dataset.direction)
    ).toStrictEqual(["clockwise", "counterclockwise"]);

    rerender(<Host effect="orbit" playback="loop" />);

    expect(trailsOf(container)).toHaveLength(1);
    expect(beamOf(container).dataset.playback).toBe("loop");
  });

  it("keeps a run going through unrelated renders", () => {
    const { container, rerender } = render(<Host playback="loop" />);
    const trails = trailsOf(container);

    rerender(
      <Host playback="loop" className="border-beam-success" style={slower} />
    );

    expect(trailsOf(container)).toStrictEqual(trails);
  });

  it("fades a stopped run out where it is", () => {
    const { container, rerender } = render(<Host playback="loop" />);
    const looping = trailsOf(container);

    rerender(<Host playback="stopped" />);

    expect(beamOf(container).dataset.playback).toBe("stopped");
    expect(trailsOf(container)).toStrictEqual(looping);
  });

  it("starts fresh trails for a new kind of run", () => {
    const { container, rerender } = render(<Host playback="loop" />);
    const looping = trailsOf(container);

    rerender(<Host playback="once" />);
    const once = trailsOf(container);

    expect(overlaps(once, looping)).toBeFalsy();

    // Leaving `stopped` shows the beam again, which restarts its CSS animations in place.
    rerender(<Host playback="stopped" />);
    rerender(<Host playback="once" />);

    expect(trailsOf(container)).toStrictEqual(once);
  });

  it("replays when its key changes", () => {
    const { container, rerender } = render(
      <button type="button" className="relative">
        <BorderBeam key={1} />
      </button>
    );

    const first = trailsOf(container);

    rerender(
      <button type="button" className="relative">
        <BorderBeam key={2} />
      </button>
    );

    expect(overlaps(trailsOf(container), first)).toBeFalsy();
  });

  it("measures the host border once a run starts, so the light sits on the rim", () => {
    const { container, rerender } = render(<Host playback="stopped" />);
    const beam = beamOf(container);

    expect(beam.style.getPropertyValue("--border-beam-border-top")).toBe("");

    rerender(<Host playback="once" />);

    expect(
      ["top", "right", "bottom", "left"].map((side) =>
        beam.style.getPropertyValue(`--border-beam-border-${side}`)
      )
    ).toStrictEqual(["1px", "1px", "1px", "1px"]);
  });

  it("forwards its ref, class and style", () => {
    const ref = vi.fn<(node: HTMLSpanElement | null) => void>();

    const { container } = render(
      <Host ref={ref} className="border-beam-info" style={slower} />
    );

    const beam = beamOf(container);

    expect(ref).toHaveBeenCalledWith(beam);
    expect(beam.className).toBe("border-beam-info");
    expect(beam.style.getPropertyValue("--border-beam-duration")).toBe("3s");
  });

  it("renders on the server without measuring", () => {
    const markup = renderToString(<Host playback="loop" />);

    expect([
      markup.includes('aria-hidden="true"'),
      markup.includes('data-playback="loop"'),
      markup.includes("--border-beam-border"),
    ]).toStrictEqual([true, true, false]);
  });

  it("hydrates without a mismatch and measures on the client", () => {
    const errors = vi.spyOn(console, "error");
    const element = <Host playback="loop" />;
    const container = document.createElement("div");
    container.append(
      document.createRange().createContextualFragment(renderToString(element))
    );
    document.body.append(container);
    const onRecoverableError = vi.fn<() => void>();

    act(() => {
      hydrateRoot(container, element, { onRecoverableError });
    });

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(errors).not.toHaveBeenCalled();
    expect(
      beamOf(container).style.getPropertyValue("--border-beam-border-left")
    ).toBe("1px");

    errors.mockRestore();
    container.remove();
  });
});

describe("border beam styles", () => {
  it("never takes pointer input", () => {
    expect(block('[data-slot="border-beam"] {')).toContain(
      "pointer-events: none;"
    );
  });

  it("removes a stopped beam once it has faded, so nothing keeps running", () => {
    const stopped = block('&[data-playback="stopped"]');

    expect(stopped).toContain("display: none;");
    expect(stopped).toContain("display 300ms allow-discrete");
  });

  it.each([
    "@media (prefers-reduced-motion: reduce)",
    "@media (forced-colors: active)",
    "@supports not (offset-path",
  ])("holds the light still under %s", (prelude) => {
    const rules = block(prelude);

    expect(rules).toMatch(
      /\[data-slot="border-beam-trail"\] \{\s*display: none;/u
    );
    expect(rules).toContain('[data-slot="border-beam-light"]');
    expect(rules).not.toContain("offset-distance");
  });

  it("uses system colours without glow in forced colours", () => {
    const rules = block("@media (forced-colors: active)");

    expect(rules).toContain("background-color: Highlight;");
    expect(rules).toContain("filter: none;");
  });

  it("derives a beam hue from a theme colour", () => {
    expect(block("@utility border-beam-*")).toContain(
      "--border-beam-color: --value(--color-*, [color]);"
    );
  });
});
