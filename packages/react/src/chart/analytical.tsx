import {
  BarChart,
  Bar,
  BarWhisker,
  BarTick,
  Grid,
  BarXAxis,
  ChartTooltip,
  boxPlotData,
  waterfallData,
  CandlestickChart as Candles,
  Candlestick,
  XAxis,
  YAxis,
  LineSparkline,
  AreaSparkline,
  BarSparkline,
  LiveLineChart as Stream,
  LiveLine,
  LiveXAxis,
  LiveYAxis,
  LineChart,
  ParticleLine as Particles,
  Line,
} from "@bklit/ui";

import { useReducedMotion } from "#reduced-motion/client";

import { ChartFrame } from "./parts";
import type { ChartBaseProps } from "./parts";

export interface BoxPlotChartProps extends ChartBaseProps {
  data: readonly { label: string; values: readonly number[] }[];
  orientation?: "horizontal" | "vertical";
}

export const BoxPlotChart = (props: BoxPlotChartProps) => {
  const rows = boxPlotData(props.data.filter((item) => item.values.length > 0));

  return (
    <ChartFrame
      {...props}
      empty={rows.length === 0}
      values={rows.map((row) => ({
        label: row.label,
        value: row.values.join(", "),
      }))}
    >
      <BarChart data={rows} xDataKey="label" orientation={props.orientation}>
        <Grid horizontal />
        <Bar dataKey="boxQ3" baseKey="boxQ1" fill="var(--chart-1)" />
        <BarWhisker
          lowKey="boxMin"
          highKey="boxMax"
          outliersKey="boxOutliers"
        />
        <BarTick valueKey="boxMedian" stroke="var(--background)" />
        <BarXAxis />
        <ChartTooltip
          rows={(point) =>
            ["boxMin", "boxQ1", "boxMedian", "boxQ3", "boxMax"].map((key) => ({
              label: key.slice(3),
              color: "var(--chart-1)",
              value: Number(point[key]),
            }))
          }
        />
      </BarChart>
    </ChartFrame>
  );
};

export interface WaterfallChartProps extends ChartBaseProps {
  data: readonly { label: string; value?: number; total?: boolean }[];
}

export const WaterfallChart = (props: WaterfallChartProps) => {
  const rows = waterfallData([...props.data]);

  return (
    <ChartFrame
      {...props}
      empty={rows.length === 0}
      values={rows.map((row) => ({
        label: row.label,
        value: row.waterfallEnd,
      }))}
    >
      <BarChart data={rows} xDataKey="label">
        <Grid horizontal />
        <Bar
          dataKey="waterfallEnd"
          baseKey="waterfallStart"
          colorKey="waterfallColor"
        />
        <BarXAxis />
        <ChartTooltip
          rows={(point) => [
            {
              label: String(point.label),
              value: Number(point.waterfallEnd),
              color: String(point.waterfallColor),
            },
          ]}
        />
      </BarChart>
    </ChartFrame>
  );
};

export interface CandlestickChartProps extends ChartBaseProps {
  data: readonly {
    date: Date;
    open: number;
    high: number;
    low: number;
    close: number;
  }[];
}

export const CandlestickChart = (props: CandlestickChartProps) => (
  <ChartFrame
    {...props}
    empty={props.data.length === 0}
    values={props.data.map((row) => ({
      label: row.date.toISOString().slice(0, 10),
      value: `Open ${row.open}, high ${row.high}, low ${row.low}, close ${row.close}`,
    }))}
  >
    <Candles data={[...props.data]}>
      <Grid horizontal />
      <Candlestick />
      <XAxis />
      <YAxis formatValue={props.format} />
      <ChartTooltip />
    </Candles>
  </ChartFrame>
);

const sparks = { line: LineSparkline, area: AreaSparkline, bar: BarSparkline };

export interface SparklineProps extends ChartBaseProps {
  data: readonly number[];
  variant?: keyof typeof sparks;
}

export const Sparkline = (props: SparklineProps) => {
  const Spark = sparks[props.variant ?? "line"];
  const height = props.height ?? 40;

  return (
    <ChartFrame {...props} height={height} empty={props.data.length === 0}>
      <Spark
        data={props.data.map((value) => ({ value }))}
        dataKey="value"
        height={height}
      />
      <span data-chart-inline-values="">{props.data.join(", ")}</span>
    </ChartFrame>
  );
};

export interface LiveLineChartProps extends ChartBaseProps {
  data: readonly { time: number; value: number }[];
  window?: number;
  paused?: boolean;
}

export const LiveLineChart = (props: LiveLineChartProps) => (
  <ChartFrame
    {...props}
    empty={props.data.length === 0}
    values={props.data.slice(-100).map((row) => ({
      label: new Date(row.time * 1000).toLocaleTimeString(props.locale, {
        timeZone: "UTC",
      }),
      value: row.value,
    }))}
  >
    <Stream
      data={[...props.data]}
      value={props.data.at(-1)?.value ?? 0}
      window={props.window}
      paused={props.paused}
    >
      <Grid horizontal />
      <LiveLine
        dataKey="value"
        momentumColors={{
          up: "var(--chart-positive)",
          down: "var(--chart-negative)",
          flat: "var(--chart-2)",
        }}
      />
      <LiveXAxis />
      <LiveYAxis />
      <ChartTooltip />
    </Stream>
  </ChartFrame>
);

type ParticleEffect = "assemble" | "comet" | "stardust";

export interface ParticleLineProps extends ChartBaseProps {
  data: readonly { date: Date; value: number }[];
  effect?: ParticleEffect;
}

export const ParticleLine = (props: ParticleLineProps) => {
  const reduced = useReducedMotion();

  return (
    <ChartFrame
      {...props}
      empty={props.data.length === 0}
      values={props.data.map((row) => ({
        label: row.date.toISOString().slice(0, 10),
        value: row.value,
      }))}
    >
      <LineChart data={[...props.data]}>
        <Grid horizontal />
        {reduced ? (
          <Line dataKey="value" animate={false} />
        ) : (
          <Particles
            dataKey="value"
            effect={props.effect}
            stroke="var(--chart-1)"
          />
        )}
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </ChartFrame>
  );
};
