import { deviation, extent, quantileSorted } from "d3-array";
import { hierarchy, pack, treemap } from "d3-hierarchy";

export interface ChartNode {
  name: string;
  value?: number;
  children?: readonly ChartNode[];
}

export type TreeLayout = "squared" | "bubbles" | "convex";

const size: [number, number] = [600, 300];

export const layoutTree = (node: ChartNode, layout: TreeLayout) => {
  const root = hierarchy(node).sum((item) =>
    item.children === undefined ? Math.max(0, item.value ?? 0) : 0
  );

  if ((root.value ?? 0) <= 0) {
    return [];
  }

  if (layout === "convex") {
    // Slant a shared edge around its midpoint so both neighboring areas stay exact.
    let cursor = 0;
    let tilt = 0;
    const children = root.children ?? [];
    const scale = size[0] / (root.value ?? 1);

    return children.map(({ data, value }, i) => {
      const width = scale * (value ?? 0);
      const x = cursor + width / 2;
      const leftTop = cursor + tilt;
      const leftBottom = cursor - tilt;
      cursor += width;
      tilt =
        (i % 2 === 0 ? 1 : -1) *
        Math.min(width, scale * (children[i + 1]?.value ?? 0)) *
        0.22;

      return {
        data,
        value,
        width,
        x,
        y: 150,
        path: `M${leftTop},0 L${cursor + tilt},0 L${cursor - tilt},300 L${leftBottom},300 Z`,
      };
    });
  }

  if (layout === "bubbles") {
    return (pack<ChartNode>().size(size).padding(4)(root).children ?? []).map(
      ({ x, y, r, data, value }) => ({
        data,
        value,
        x,
        y,
        width: 2 * r,
        path: `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0`,
      })
    );
  }

  return (treemap<ChartNode>().size(size).padding(3)(root).children ?? []).map(
    ({ x0, y0, x1, y1, data, value }) => {
      const width = x1 - x0;

      return {
        data,
        value,
        width,
        x: (x0 + x1) / 2,
        y: (y0 + y1) / 2,
        path: `M${x0},${y0} H${x1} V${y1} H${x0} Z`,
      };
    }
  );
};

/** Gaussian kernel with Silverman's robust bandwidth. Constant samples get a finite width. */
export const density = (
  samples: readonly number[],
  minimum: number,
  maximum: number
) => {
  const sorted = samples.filter(Number.isFinite).toSorted((a, b) => a - b);
  const quartile = (p: number) => quantileSorted(sorted, p) ?? 0;
  const iqr = (quartile(0.75) - quartile(0.25)) / 1.34;
  const spread = deviation(sorted) ?? 0;
  const range = Math.max(maximum - minimum, Number.EPSILON);

  const bandwidth = Math.max(
    range / 80,
    0.9 *
      Math.min(spread, iqr > 0 ? iqr : spread) *
      Math.max(1, sorted.length) ** -0.2
  );

  const points = Array.from({ length: 81 }, (_, i) => {
    const value = minimum + (range * i) / 80;

    const weight = sorted.reduce(
      (total, x) => total + Math.exp(-0.5 * ((x - value) / bandwidth) ** 2),
      0
    );

    return { weight, y: 260 - i * 3 };
  });

  const peak = Math.max(Number.EPSILON, ...points.map((point) => point.weight));

  return {
    points: points.map(({ weight, y }) => ({ y, width: weight / peak })),
    median: quartile(0.5),
    q1: quartile(0.25),
    q3: quartile(0.75),
  };
};

export const sampleDomain = (values: readonly number[]) => {
  const [low = 0, high = 1] = extent(values);
  const padding = high === low ? 1 : (high - low) * 0.1;

  return { minimum: low - padding, maximum: high + padding };
};
