import * as React from "react";

import { density, layoutTree, sampleDomain } from "./geometry";
import type { ChartNode, TreeLayout } from "./geometry";
import { ChartFrame } from "./parts";
import type { ChartBaseProps } from "./parts";

export interface TreemapChartProps extends ChartBaseProps {
  data: ChartNode;
  layout?: TreeLayout;
  contours?: boolean;
}

export const TreemapChart = (props: TreemapChartProps) => {
  const { data, layout = "squared", contours = false } = props;
  const [path, setPath] = React.useState<string[]>([]);

  let current = data;

  for (const name of path) {
    const child = current.children?.find((item) => item.name === name);

    if (child === undefined) {
      break;
    }

    current = child;
  }

  const cells = layoutTree(current, layout);

  return (
    <ChartFrame {...props} empty={cells.length === 0}>
      <div data-chart-tree="">
        {path.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setPath(path.slice(0, -1));
            }}
          >
            {data.name} / {path.join(" / ")}
          </button>
        )}
        <svg viewBox="0 0 600 300" aria-label={props.ariaLabel}>
          {cells.map((cell, i) => (
            <g
              key={cell.data.name}
              transform={`translate(${cell.x} ${cell.y})`}
            >
              <title>
                {cell.data.name} {cell.value}
              </title>
              <path
                d={cell.path}
                transform={`translate(${-cell.x} ${-cell.y})`}
                fill={`var(--chart-${(i % 6) + 1})`}
                fillOpacity={0.28}
              />
              {contours && (
                <path
                  d={cell.path}
                  transform={`scale(0.92) translate(${-cell.x} ${-cell.y})`}
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={0.3}
                />
              )}
              {cell.width > cell.data.name.length * 8 && (
                <text textAnchor="middle" fill="currentColor">
                  {cell.data.name}
                </text>
              )}
            </g>
          ))}
        </svg>
        <div data-chart-legend="">
          {cells.map((cell) => (
            <button
              type="button"
              key={cell.data.name}
              disabled={(cell.data.children?.length ?? 0) === 0}
              onClick={() => {
                setPath([...path, cell.data.name]);
              }}
            >
              {cell.data.name} {cell.value}
            </button>
          ))}
        </div>
      </div>
    </ChartFrame>
  );
};

export interface ViolinChartProps extends ChartBaseProps {
  data: readonly {
    label: string;
    values: readonly number[];
    comparison?: readonly number[];
  }[];
  variant?: "violin" | "raincloud" | "box";
  orientation?: "horizontal" | "vertical";
}

const profilePoints = (
  points: readonly { width: number; y: number }[],
  side: number,
  half: number
) => points.map((point) => `${point.width * half * side},${point.y}`).join(" ");

export const ViolinChart = (props: ViolinChartProps) => {
  const { data, variant = "violin", orientation } = props;

  const values = data.flatMap((item) =>
    [...item.values, ...(item.comparison ?? [])].filter(Number.isFinite)
  );

  const { minimum, maximum } = sampleDomain(values);
  const y = (n: number) => 260 - (240 * (n - minimum)) / (maximum - minimum);
  const step = 600 / Math.max(data.length, 1);
  const half = step * 0.4;
  const horizontal = orientation === "horizontal";

  return (
    <ChartFrame
      {...props}
      empty={values.length === 0}
      values={data.map((item) => ({
        label: item.label,
        value: [item.values.join(", "), item.comparison?.join(", ")].join(" "),
      }))}
    >
      <svg
        viewBox={horizontal ? "0 0 300 600" : "0 0 600 300"}
        aria-label={props.ariaLabel}
      >
        <g transform={horizontal ? "translate(0 600) rotate(-90)" : undefined}>
          {data.map(({ label, values: samples, comparison }, i) => {
            const { points, median, q1, q3 } = density(
              samples,
              minimum,
              maximum
            );

            const right =
              comparison === undefined
                ? points
                : density(comparison, minimum, maximum).points;

            return (
              <g key={label} transform={`translate(${step * (i + 0.5)} 0)`}>
                <title>
                  {label} {median}
                </title>
                {variant !== "box" && (
                  <polygon
                    points={profilePoints(points, -1, half)}
                    fill="var(--chart-1)"
                    fillOpacity={0.55}
                  />
                )}
                {variant === "violin" && (
                  <polygon
                    points={profilePoints(right, 1, half)}
                    fill={
                      comparison === undefined
                        ? "var(--chart-1)"
                        : "var(--chart-2)"
                    }
                    fillOpacity={0.55}
                  />
                )}
                {variant === "raincloud" &&
                  samples.map((sample, j) => (
                    <circle
                      key={`${sample}-${j}`}
                      cx={6 + half * ((j * 0.618) % 1)}
                      cy={y(sample)}
                      r={2}
                      fill="var(--chart-2)"
                    />
                  ))}
                <line
                  y1={y(q1)}
                  y2={y(q3)}
                  stroke="currentColor"
                  strokeWidth={6}
                />
                <circle
                  cy={y(median)}
                  r={3}
                  fill="var(--background)"
                  stroke="currentColor"
                />
                <text y={285} textAnchor="middle" fill="currentColor">
                  {label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </ChartFrame>
  );
};
