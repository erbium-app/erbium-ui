import {
  LineChart as Lines,
  AreaChart as Areas,
  BarChart as Bars,
  ComposedChart as Mixed,
  Line,
  Area,
  Bar,
  BarDepthBack,
  BarDepthFront,
  BarPulse,
  BarColumnTrack,
  PatternPreset,
  PatternArea,
  DitherPattern,
  ChartShaderReveal,
  BarSquares,
  BarLollipop,
  SeriesBar,
  Grid,
  XAxis,
  YAxis,
  BarXAxis,
  BarYAxis,
  ChartTooltip,
  Band,
  Background,
  TrendLine,
  Weekends,
  Deadline,
  ChartBrush,
  ProfitLossLine as SignedLine,
  ChartCallout,
  ReferenceArea,
  ProjectionLine,
  ChartMarkers,
  LineBackdrop,
} from "@bklit/ui";
import { curveLinear, curveMonotoneX, curveStepAfter } from "d3-shape";
import * as React from "react";

import { useReducedMotion } from "#reduced-motion/client";

import { chartPosition, chartNumberFormat, formatChartIndex } from "./core";
import type { ChartSeries, ChartValue, ResolvedChartSeries } from "./core";
import { ChartFrame, useChartSeries } from "./parts";
import type { ChartFrameProps } from "./parts";

type ChartBackground = "dots" | "grid" | "horizontal" | "vertical";

type ChartFill = "solid" | "gradient" | "pattern" | "dither";

type ChartVariant =
  | "glass"
  | "pulse"
  | "default"
  | "squares"
  | "lollipop"
  | "glow";

const curves = {
  smooth: curveMonotoneX,
  linear: curveLinear,
  step: curveStepAfter,
};

export type ChartCurve = keyof typeof curves;

export type ChartIndexType = "time" | "category" | "number";

type Mark = "line" | "area" | "bar" | "profit-loss";

type Kind = Mark | "composed";

export interface PlotSeries<K extends string = string> extends ChartSeries<K> {
  mark?: Mark;
  axis?: "primary" | "secondary";
}

export interface CartesianProps<
  I extends string,
  K extends string,
> extends ChartFrameProps {
  data: readonly (Record<I, ChartValue> & Partial<Record<K, number | null>>)[];
  index: I;
  indexType?: ChartIndexType;
  indexFormat?: (value: ChartValue) => string;
  series: readonly PlotSeries<K>[];
  axis?: boolean;
  grid?: boolean;
  curve?: ChartCurve;
  points?: boolean;
  stacked?: boolean;
  orientation?: "horizontal" | "vertical";
  variant?: ChartVariant;
  fill?: ChartFill;
  reveal?: "aurora" | "strings";
  range?: [Date, Date];
  showValues?: boolean;
  track?: boolean;
  baseKey?: string;
  xAxis?: boolean;
  yAxis?: boolean;
  band?: { lower: string; upper: string; label?: string };
  background?: ChartBackground;
  trend?: K;
  children?: React.ReactNode;
}

const barVariants = {
  default: Bar,
  squares: BarSquares,
  lollipop: BarLollipop,
  glow: Bar,
  glass: Bar,
  pulse: Bar,
};

const markElement = (
  item: ResolvedChartSeries,
  kind: Kind,
  secondary: boolean,
  props: Pick<
    CartesianProps<string, string>,
    "variant" | "curve" | "points" | "fill"
  >
) => {
  const { key, color } = item;
  const curve = curves[props.curve ?? "smooth"];
  const yAxisId = secondary ? "right" : "left";

  if (kind === "profit-loss") {
    return <SignedLine key={key} dataKey={key} />;
  }

  if (kind === "area") {
    return (
      <Area
        yAxisId={yAxisId}
        key={key}
        dataKey={key}
        stroke={color}
        fill={color}
        curve={curve}
        fillOpacity={
          props.fill === "pattern" || props.fill === "dither" ? 0 : 0.35
        }
        gradientToOpacity={props.fill === "solid" ? 0.35 : 0}
        showMarkers={props.points}
      />
    );
  }

  if (kind === "bar") {
    return <SeriesBar yAxisId={yAxisId} key={key} dataKey={key} fill={color} />;
  }

  return (
    <Line
      yAxisId={yAxisId}
      key={key}
      dataKey={key}
      stroke={color}
      curve={curve}
      showMarkers={props.points}
      glow={props.variant === "glow"}
    />
  );
};

type PlotProps<I extends string, K extends string> = Omit<
  CartesianProps<I, K>,
  "data"
> & {
  data: readonly (Record<I, ChartValue> &
    Partial<Record<K, ChartValue | null>>)[];
  kind: Kind;
};

const plotLayers = <I extends string, K extends string>(
  props: PlotProps<I, K>,
  visible: ResolvedChartSeries<K>[],
  id: string,
  reduced: boolean
) => {
  const { kind, series } = props;
  const bars = kind === "bar";

  const depth =
    kind === "bar" && (props.variant === "glass" || props.variant === "pulse");

  const textured = props.fill === "pattern" || props.fill === "dither";
  const patternId = (i: number) => `${id}-fill-${i}`;
  const ink = (i: number) => `url(#${patternId(i)})`;

  const Column = barVariants[props.variant ?? "default"];
  const marks = new Map(series.map((item) => [item.key, item]));

  const definitions =
    textured &&
    visible.map((item, i) =>
      props.fill === "pattern" ? (
        <PatternPreset
          key={`PatternPreset-${item.key}`}
          id={patternId(i)}
          color={item.color}
          preset="diagonal-up"
        />
      ) : (
        <DitherPattern
          key={`DitherPattern-${item.key}`}
          id={patternId(i)}
          color={item.color}
        />
      )
    );

  return [
    definitions,
    depth &&
      visible.map((item) => (
        <BarDepthBack
          key={`BarDepthBack-${item.key}`}
          dataKey={item.key}
          color={item.color}
        />
      )),
    bars && props.track === true && <BarColumnTrack key="track" />,
    kind === "area" &&
      textured &&
      visible.map((item, i) => (
        <PatternArea
          key={`PatternArea-${item.key}`}
          dataKey={item.key}
          curve={curves[props.curve ?? "smooth"]}
          fill={ink(i)}
        />
      )),
    visible.map((item, i) =>
      bars ? (
        <Column
          key={item.key}
          dataKey={item.key}
          fill={textured ? ink(i) : item.color}
          perspective={depth}
          baseKey={props.baseKey}
          showValue={props.showValues}
        />
      ) : (
        markElement(
          item,
          kind === "composed" ? (marks.get(item.key)?.mark ?? "line") : kind,
          marks.get(item.key)?.axis === "secondary",
          props
        )
      )
    ),
    depth &&
      visible.map((item) => (
        <BarDepthFront key={`BarDepthFront-${item.key}`} dataKey={item.key} />
      )),
    depth &&
      !reduced &&
      props.variant === "pulse" &&
      visible.map((item) => (
        <BarPulse
          key={`BarPulse-${item.key}`}
          dataKey={item.key}
          activeIndex={props.data.length - 1}
        />
      )),
    props.reveal !== undefined && !reduced && (
      <ChartShaderReveal
        key="reveal"
        effect={props.reveal}
        fill={kind !== "line"}
      />
    ),
  ];
};

const positionRows = <I extends string, K extends string>(
  props: PlotProps<I, K>,
  labels: string[]
) => {
  const { data, index } = props;
  const bars = props.kind === "bar";

  return data.map((row, i) => ({
    ...row,
    __position: bars
      ? labels[i]
      : chartPosition(
          props.indexType === "category" ? String(row[index]) : row[index],
          i
        ),
  }));
};

export const Cartesian = <I extends string, K extends string>(
  props: PlotProps<I, K>
) => {
  const {
    data,
    index,
    series,
    kind,
    indexFormat,
    grid = true,
    axis = true,
    tooltip = true,
    band,
    orientation,
    stacked,
    background,
    trend,
    children,
  } = props;

  const state = useChartSeries(series, props);
  const reduced = useReducedMotion();
  const id = React.useId();

  const format = props.format ?? chartNumberFormat(undefined, props.locale);

  const labelFor =
    indexFormat ??
    ((value: ChartValue) => formatChartIndex(value, props.locale));

  const labels = data.map((row) => labelFor(row[index]));

  const bars = kind === "bar";

  const rows = positionRows(props, labels);

  const Shell = {
    bar: Bars,
    line: Lines,
    area: Areas,
    composed: Mixed,
    "profit-loss": Lines,
  }[kind];

  const summary = (
    <table>
      <tbody>
        {data.map((row, i) => (
          <tr key={String(row[index])}>
            <th scope="row">{labels[i]}</th>
            {state.visible.map((item) => (
              <td key={item.key}>
                {item.label}{" "}
                {Number.isFinite(row[item.key])
                  ? format(Number(row[item.key]))
                  : "—"}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <ChartFrame
      {...props}
      state={state}
      empty={data.length === 0 || state.visible.length === 0}
      summary={summary}
    >
      <Shell
        data={rows}
        xDataKey="__position"
        aspectRatio="auto"
        orientation={orientation}
        stacked={stacked}
        xDomain={props.range}
      >
        {background !== undefined && <Background pattern={background} />}
        {grid && <Grid horizontal />}
        {band !== undefined && (
          <Band
            lowerKey={band.lower}
            upperKey={band.upper}
            label={band.label}
            fill={state.visible[0]?.color}
          />
        )}
        {plotLayers(props, state.visible, id, reduced)}
        {trend !== undefined && <TrendLine dataKey={trend} />}
        {children}
        {series.some((item) => item.axis === "secondary") && (
          <YAxis orientation="right" yAxisId="right" />
        )}
        {(props.xAxis ?? axis) &&
          (bars ? (
            <BarXAxis formatValue={format} />
          ) : (
            <XAxis labels={labels} />
          ))}
        {(props.yAxis ?? axis) &&
          (bars ? <BarYAxis /> : <YAxis formatValue={format} />)}
        {tooltip && (
          <ChartTooltip
            dateLabels={labels}
            rows={(point) =>
              state.visible.flatMap((item) =>
                Number.isFinite(point[item.key])
                  ? [
                      {
                        color: item.color,
                        label: item.label,
                        value: format(Number(point[item.key])),
                      },
                    ]
                  : []
              )
            }
          />
        )}
      </Shell>
    </ChartFrame>
  );
};

type SeriesProps<I extends string, K extends string> = Pick<
  CartesianProps<I, K>,
  | "data"
  | "index"
  | "indexType"
  | "indexFormat"
  | "axis"
  | "grid"
  | "background"
  | "children"
  | "xAxis"
  | "yAxis"
> &
  ChartFrameProps & { series: readonly ChartSeries<K>[] };

type ContinuousProps<I extends string, K extends string> = SeriesProps<I, K> &
  Pick<
    CartesianProps<I, K>,
    "curve" | "points" | "range" | "band" | "trend" | "reveal"
  >;

export type LineChartProps<
  I extends string,
  K extends string,
> = ContinuousProps<I, K> & { variant?: "default" | "glow" };

export type AreaChartProps<
  I extends string,
  K extends string,
> = ContinuousProps<I, K> & { stacked?: boolean; fill?: ChartFill };

export type BarChartProps<I extends string, K extends string> = SeriesProps<
  I,
  K
> &
  Pick<
    CartesianProps<I, K>,
    "orientation" | "baseKey" | "track" | "stacked" | "showValues" | "trend"
  > & {
    variant?: Exclude<ChartVariant, "glow">;
    fill?: "solid" | "pattern" | "dither";
  };

export type ComposedChartProps<I extends string, K extends string> = Omit<
  ContinuousProps<I, K>,
  "series"
> &
  Pick<CartesianProps<I, K>, "series" | "stacked">;

export type ProfitLossLineProps<
  I extends string,
  K extends string,
> = SeriesProps<I, K> & { range?: [Date, Date] };

export const LineChart = <I extends string, K extends string>(
  props: LineChartProps<I, K>
) => <Cartesian {...props} kind="line" />;

export const AreaChart = <I extends string, K extends string>(
  props: AreaChartProps<I, K>
) => <Cartesian {...props} kind="area" />;

export const BarChart = <I extends string, K extends string>(
  props: BarChartProps<I, K>
) => <Cartesian {...props} kind="bar" />;

export const ComposedChart = <I extends string, K extends string>(
  props: ComposedChartProps<I, K>
) => <Cartesian {...props} kind="composed" />;

export const ProfitLossLine = <I extends string, K extends string>(
  props: ProfitLossLineProps<I, K>
) => <Cartesian {...props} kind="profit-loss" />;

export const overlays = {
  ReferenceArea,
  Weekends,
  Deadline,
  Brush: ChartBrush,
  Callout: ChartCallout,

  Projection: ProjectionLine,
  Markers: ChartMarkers,
  Backdrop: LineBackdrop,
};
