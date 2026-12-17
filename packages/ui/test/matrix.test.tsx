import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";

import { Matrix, matrixMotions } from "#blocks/matrix";
import type { MatrixMotion } from "#blocks/matrix";

const matrixOf = (container: HTMLElement) => {
  const matrix = container.querySelector<SVGElement>('[data-slot="matrix"]');

  if (matrix === null) {
    throw new Error("No matrix was rendered");
  }

  return matrix;
};

const dotsOf = (container: HTMLElement) => [
  ...container.querySelectorAll<SVGElement>('[data-slot="matrix"] > g'),
];

const phasesOf = (container: HTMLElement) =>
  dotsOf(container).map((dot) =>
    Number(dot.style.getPropertyValue("--matrix-phase"))
  );

const column: MatrixMotion = {
  dots: ["x...o"],
  duration: 900,
  effect: "--hop",
  order: [[0, 1, 2, 3, 3]],
};

describe(Matrix, () => {
  it("is decorative until it has a name", () => {
    const { container, rerender } = render(<Matrix />);

    expect(screen.queryByRole("img")).toBeNull();
    expect(matrixOf(container).getAttribute("aria-hidden")).toBe("true");

    rerender(<Matrix aria-label="Saving" />);

    expect(screen.getByRole("img", { name: "Saving" })).toBeDefined();
  });

  it.each(Object.entries(matrixMotions))(
    "draws %s as five rows of five, inside one cycle",
    (_name, motion) => {
      expect(motion.dots).toHaveLength(5);
      expect(motion.dots.join("\n")).toMatch(/^(?:[.ox]{5}\n){4}[.ox]{5}$/u);

      const { container } = render(<Matrix motion={motion} />);
      const phases = phasesOf(container);

      expect(phases).toHaveLength(25);
      expect(Math.min(...phases)).toBeGreaterThanOrEqual(0);
      expect(Math.max(...phases)).toBeLessThan(1);
    }
  );

  it("leaves its size to the slot it is in", () => {
    const { container } = render(<Matrix />);
    const matrix = matrixOf(container);

    // Icon slots size an svg only while its class names no size.
    expect(matrix.getAttribute("width")).toBe("16");
    expect(matrix.getAttribute("class")).not.toContain("size-");
  });

  it("plays a motion of your own", () => {
    const { container } = render(<Matrix motion={column} />);
    const { style } = matrixOf(container);
    const dots = dotsOf(container);

    expect(style.getPropertyValue("--matrix-effect")).toBe("--hop");
    expect(style.getPropertyValue("--matrix-cycle")).toBe("900ms");
    // Four turns in a cycle, and a steady dot keeps none.
    expect(phasesOf(container).slice(0, 5)).toStrictEqual([
      0, 0.25, 0.5, 0.75, 0,
    ]);
    expect(dots.slice(0, 5).map((dot) => dot.dataset.dot)).toStrictEqual([
      "lit",
      "dim",
      "dim",
      "dim",
      "steady",
    ]);
  });

  it("restarts for a new motion or playback, and not for other renders", () => {
    const { container, rerender } = render(<Matrix motion="scan" />);
    const first = matrixOf(container);

    rerender(<Matrix motion="scan" className="text-info" />);

    expect(matrixOf(container)).toBe(first);

    rerender(<Matrix motion="radar" />);
    const second = matrixOf(container);

    expect(second).not.toBe(first);

    rerender(<Matrix motion="radar" playback="once" />);

    expect(matrixOf(container)).not.toBe(second);
  });

  it("gives each matrix its own glow", () => {
    const { container } = render(
      <>
        <Matrix />
        <Matrix />
      </>
    );

    const glows = [...container.querySelectorAll("radialGradient")].map(
      ({ id }) => id
    );

    expect(new Set(glows).size).toBe(2);

    for (const [index, matrix] of [
      ...container.querySelectorAll<SVGElement>('[data-slot="matrix"]'),
    ].entries()) {
      expect(matrix.style.getPropertyValue("--matrix-glow")).toBe(
        `url(#${glows[index]})`
      );
    }
  });

  it("is already moving in the server's markup", () => {
    const html = renderToString(<Matrix motion="orbit" />);

    expect(html).toContain("--matrix-effect:matrix-lap");
    expect(html.match(/data-dot=/gu)).toHaveLength(25);
  });
});
