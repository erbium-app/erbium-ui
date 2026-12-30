import { Tooltip } from "@base-ui/react/tooltip";
import {
  PieChart as Pie,
  PieSlice,
  DitherPattern,
  PieCenter,
  PieTicks,
  RadarChart as Radar,
  RadarArea,
  RadarGrid,
  RadarLabels,
  RadarAxis,
  ScatterChart as ScatterPlot,
  Scatter,
  Grid,
  XAxis,
  YAxis,
  ChartTooltip,
} from "@bklit/ui";
import * as React from "react";

import { chartNumberFormat, chartPosition, formatChartIndex } from "./core";
import type { ChartSeries, ChartFormat, ChartValue } from "./core";
import { ChartFrame, useChartSeries } from "./parts";
import type { ChartFrameProps } from "./parts";

export interface PieChartProps<
  I extends string,
  V extends string,
> extends ChartFrameProps {
  data: readonly (Record<I, ChartValue> & Record<V, number>)[];
  index: I;
  value: V;
  series?: readonly ChartSeries[];
  center?: React.ReactNode;
  donut?: boolean;
  ticks?: boolean;
  dither?: boolean;
}

export const PieChart = <I extends string, V extends string>(
  props: PieChartProps<I, V>
) => {
  const {
    data,
    index,
    value,
    donut = true,
    center,
    height = 240,
    series,
    ticks = false,
  } = props;

  const pattern = React.useId();

  const values = new Map(data.map((row) => [String(row[index]), row[value]]));

  const state = useChartSeries(
    series ?? data.map((row) => ({ key: String(row[index]) })),
    props
  );

  const slices = state.visible.map((item) => ({
    ...item,
    value: values.get(item.key) ?? 0,
  }));

  const format = props.format ?? chartNumberFormat(undefined, props.locale);

  return (
    <ChartFrame
      {...props}
      height={height}
      state={state}
      empty={!slices.some((item) => item.value > 0)}
      summary={
        <ul>
          {slices.map((item) => (
            <li key={item.key}>
              {item.label} {format(item.value)}
            </li>
          ))}
        </ul>
      }
    >
      <Pie data={slices} size={height} innerRadius={donut ? height * 0.28 : 0}>
        {props.dither === true && (
          <DitherPattern
            id={pattern}
            kind="radial"
            colors={slices.map((item) => item.color)}
          />
        )}
        {slices.map((item, i) => (
          <PieSlice
            key={item.key}
            index={i}
            color={item.color}
            fill={props.dither === true ? `url(#${pattern}-${i})` : undefined}
          />
        ))}
        {ticks && <PieTicks />}
        {donut && center !== undefined && (
          <PieCenter>
            {() => <span data-chart-center="">{center}</span>}
          </PieCenter>
        )}
      </Pie>
    </ChartFrame>
  );
};

export interface RadarChartProps<
  I extends string,
  K extends string,
> extends ChartFrameProps {
  data: readonly (Record<I, ChartValue> & Record<K, number>)[];
  index: I;
  series: readonly ChartSeries<K>[];
  max?: number;
  rings?: number;
  points?: boolean;
}

export const RadarChart = <I extends string, K extends string>(
  props: RadarChartProps<I, K>
) => {
  const { data, index, series, rings, points, height = 280 } = props;
  const state = useChartSeries(series, props);

  const maximum =
    props.max ??
    Math.max(1, ...data.flatMap((row) => series.map((item) => row[item.key])));

  const metrics = data.map((row) => ({
    key: String(row[index]),
    label: formatChartIndex(row[index], props.locale),
  }));

  const groups = state.visible.map((item) => ({
    ...item,
    values: Object.fromEntries(
      data.map((row) => [String(row[index]), (100 * row[item.key]) / maximum])
    ),
  }));

  return (
    <ChartFrame
      {...props}
      height={height}
      state={state}
      empty={groups.length === 0 || metrics.length === 0}
      values={data.map((row) => ({
        label: String(row[index]),
        value: state.visible
          .map((item) => `${item.label} ${row[item.key]}`)
          .join(", "),
      }))}
    >
      <Radar data={groups} metrics={metrics} levels={rings} size={height}>
        <RadarGrid />
        <RadarAxis />
        {groups.map((item, i) => (
          <RadarArea index={i} key={item.key} showPoints={points} />
        ))}
        <RadarLabels />
      </Radar>
    </ChartFrame>
  );
};

export interface ScatterChartProps<
  X extends string,
  Y extends string,
  G extends string = never,
> extends ChartFrameProps {
  data: readonly (Record<X | Y, number> & Partial<Record<G, ChartValue>>)[];
  x: X;
  y: Y;
  group?: G;
  series?: readonly ChartSeries[];
  xLabel?: string;
  yLabel?: string;
  xFormat?: ChartFormat;
  radius?: number;
  grid?: boolean;
  jitter?: boolean;
  variant?: "ring" | "gradient";
}

export const ScatterChart = <
  X extends string,
  Y extends string,
  G extends string = never,
>(
  props: ScatterChartProps<X, Y, G>
) => {
  const {
    x,
    y,
    group,
    data,
    series,
    grid = true,
    tooltip = true,
    variant,
    jitter,
    radius,
  } = props;

  const keys = data.map((row) =>
    group === undefined ? y : String(row[group])
  );

  const state = useChartSeries(
    series ?? [...new Set(keys)].map((key) => ({ key })),
    props
  );

  const included = new Set(state.visible.map((item) => item.key));

  const rows = data.flatMap((row, i) => {
    const key = keys[i] ?? y;

    return included.has(key)
      ? [{ date: chartPosition(row[x], i), [key]: row[y], position: row[x] }]
      : [];
  });

  const formatX = props.xFormat ?? chartNumberFormat(undefined, props.locale);
  const formatY = props.format ?? chartNumberFormat(undefined, props.locale);
  const labels = rows.map((row) => formatX(row.position));

  return (
    <ChartFrame
      {...props}
      state={state}
      empty={rows.length === 0}
      values={rows.map((row, i) => ({
        label: `${props.xLabel ?? x} ${labels[i]}`,
        value: state.visible
          .flatMap((item) =>
            Number.isFinite(row[item.key])
              ? [
                  `${item.label} ${props.yLabel ?? y} ${formatY(Number(row[item.key]))}`,
                ]
              : []
          )
          .join(", "),
      }))}
    >
      <ScatterPlot
        data={rows}
        aspectRatio="auto"
        jitter={jitter}
        formatXLabel={(date) => formatX(date.getTime() / 1000)}
      >
        {grid && <Grid horizontal />}
        {state.visible.map((item) => (
          <Scatter
            key={item.key}
            dataKey={item.key}
            fill={item.color}
            radius={radius}
            strokeWidth={variant === "ring" ? 2 : 0}
            yGradient={variant === "gradient"}
          />
        ))}
        <XAxis labels={labels} />
        <YAxis formatValue={formatY} />
        {tooltip && (
          <ChartTooltip
            dateLabels={labels}
            rows={(point) =>
              state.visible.flatMap((item) =>
                Number.isFinite(point[item.key])
                  ? [
                      {
                        label: item.label,
                        color: item.color,
                        value: formatY(Number(point[item.key])),
                      },
                    ]
                  : []
              )
            }
          />
        )}
      </ScatterPlot>
    </ChartFrame>
  );
};

const key = (a: ChartValue, b: ChartValue) => JSON.stringify([a, b]);

export interface HeatmapChartProps<
  X extends string,
  Y extends string,
  V extends string,
> extends ChartFrameProps {
  data: readonly (Record<X | Y, ChartValue> & Record<V, number | null>)[];
  x: X;
  y: Y;
  value: V;
  columns?: readonly ChartValue[];
  rows?: readonly ChartValue[];
  color?: string;
}

export const HeatmapChart = <
  X extends string,
  Y extends string,
  V extends string,
>(
  props: HeatmapChartProps<X, Y, V>
) => {
  const {
    x,
    y,
    value,
    data,
    locale,
    color = "var(--chart-1)",
    legend = true,
    tooltip = true,
  } = props;

  const columns = props.columns ?? [...new Set(data.map((row) => row[x]))];
  const rows = props.rows ?? [...new Set(data.map((row) => row[y]))];
  const cells = new Map(data.map((row) => [key(row[x], row[y]), row[value]]));
  const maximum = Math.max(1, ...data.map((row) => row[value] ?? 0));
  const format = props.format ?? chartNumberFormat(undefined, locale);

  return (
    <ChartFrame {...props} empty={data.length === 0}>
      <table data-chart-matrix="">
        {legend && (
          <caption>
            <span>{format(0)}</span>
            {[0, 1, 2, 3, 4].map((level) => {
              const style: React.CSSProperties &
                Record<"--chart-cell" | "--chart-strength", string> = {
                "--chart-cell": color,
                "--chart-strength": `${12 + level * 20}%`,
              };

              return <span data-chart-level="" key={level} style={style} />;
            })}
            <span>{format(maximum)}</span>
          </caption>
        )}
        <thead>
          <tr>
            <th aria-label={y} />
            {columns.map((column) => (
              <th key={String(column)} scope="col">
                {formatChartIndex(column, locale)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={String(row)}>
              <th scope="row">{formatChartIndex(row, locale)}</th>
              {columns.map((column) => {
                const n = cells.get(key(column, row)) ?? null;
                const text = n === null ? "—" : format(n);

                const style: React.CSSProperties &
                  Record<"--chart-cell" | "--chart-strength", string> = {
                  "--chart-cell": color,
                  "--chart-strength":
                    n === null
                      ? "0%"
                      : `${12 + Math.round((4 * n) / maximum) * 20}%`,
                };

                return (
                  <td key={String(column)} style={style}>
                    {tooltip && n !== null ? (
                      <Tooltip.Root>
                        <Tooltip.Trigger
                          delay={100}
                          aria-label={`${formatChartIndex(row, locale)}, ${formatChartIndex(column, locale)}, ${text}`}
                        >
                          <span>{text}</span>
                        </Tooltip.Trigger>
                        <Tooltip.Portal>
                          <Tooltip.Positioner
                            sideOffset={6}
                            data-chart-positioner=""
                          >
                            <Tooltip.Popup data-chart-popup="">
                              {formatChartIndex(row, locale)} ·{" "}
                              {formatChartIndex(column, locale)} · {text}
                            </Tooltip.Popup>
                          </Tooltip.Positioner>
                        </Tooltip.Portal>
                      </Tooltip.Root>
                    ) : (
                      <span>{text}</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </ChartFrame>
  );
};
