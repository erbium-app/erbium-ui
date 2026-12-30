import {
  Gauge,
  FunnelChart as Funnel,
  RingChart as Rings,
  Ring,
  RingGrid,
  RingLabels,
  RingCenter,
  RadialChart as Radial,
  RadialAxis,
  RadialLine,
  RadialBar,
  RadialArea,
  RadialDotBar,
  RadialRingBar,
  RadialCenter,
  RadialScrubber,
} from "@bklit/ui";

import type { ChartSeries } from "./core";
import { ChartFrame, useChartSeries } from "./parts";
import type { ChartBaseProps, ChartFrameProps } from "./parts";

export interface GaugeChartProps extends ChartBaseProps {
  value: number;
  orientation?: "arc" | "linear";
}

export const GaugeChart = (props: GaugeChartProps) => (
  <ChartFrame {...props} ariaLabel={`${props.ariaLabel} ${props.value}%`}>
    <Gauge value={props.value} orientation={props.orientation} />
  </ChartFrame>
);

export interface FunnelChartProps extends ChartBaseProps {
  data: readonly { label: string; value: number }[];
}

export const FunnelChart = (props: FunnelChartProps) => (
  <ChartFrame {...props} empty={props.data.length === 0} values={props.data}>
    <Funnel data={[...props.data]} />
  </ChartFrame>
);

export interface RingChartProps extends ChartBaseProps {
  data: readonly { label: string; value: number; maxValue: number }[];
}

export const RingChart = (props: RingChartProps) => (
  <ChartFrame
    {...props}
    empty={props.data.length === 0}
    values={props.data.map((item) => ({
      label: item.label,
      value: `${item.value} / ${item.maxValue}`,
    }))}
  >
    <Rings data={[...props.data]} size={props.height ?? 260}>
      <RingGrid />
      {props.data.map((item, index) => (
        <Ring key={item.label} index={index} />
      ))}
      <RingLabels />
      <RingCenter />
    </Rings>
  </ChartFrame>
);

type RadialVariant = "bar" | "area" | "line" | "dots" | "rings";

export interface RadialChartProps extends ChartFrameProps {
  data: readonly Record<string, number | string | Date | null>[];
  index: string;
  series: readonly ChartSeries[];
  variant?: RadialVariant;
  scrubber?: boolean;
  startAngle?: number;
  endAngle?: number;
}

export const RadialChart = (props: RadialChartProps) => {
  const { variant = "bar", scrubber = false } = props;

  const state = useChartSeries(props.series, props);

  const series = state.visible.map(({ key, label, color }) => ({
    dataKey: key,
    label,
    color,
  }));

  return (
    <ChartFrame
      {...props}
      state={state}
      empty={props.data.length === 0 || series.length === 0}
      values={props.data.map((row) => ({
        label: String(row[props.index]),
        value: series
          .map((item) => `${item.label} ${String(row[item.dataKey])}`)
          .join(", "),
      }))}
    >
      <Radial
        data={[...props.data]}
        series={series}
        xDataKey={props.index}
        startAngle={props.startAngle}
        endAngle={props.endAngle}
      >
        <RadialAxis />
        {variant === "dots" && <RadialDotBar />}
        {variant === "bar" && <RadialBar />}
        {variant === "rings" && <RadialRingBar />}
        {variant === "line" &&
          series.map((item) => (
            <RadialLine key={item.dataKey} dataKey={item.dataKey} />
          ))}
        {variant === "area" &&
          series.map((item) => (
            <RadialArea key={item.dataKey} dataKey={item.dataKey} />
          ))}
        <RadialCenter />
        {scrubber && <RadialScrubber />}
      </Radial>
    </ChartFrame>
  );
};
