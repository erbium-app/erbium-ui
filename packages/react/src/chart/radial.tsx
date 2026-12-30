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
import { resolveChartSeries } from "./core";
import { ChartFrame } from "./parts";
import type { ChartFrameProps } from "./parts";

export interface GaugeChartProps extends ChartFrameProps {
  value: number;
  orientation?: "arc" | "linear";
}

export const GaugeChart = (props: GaugeChartProps) => (
  <ChartFrame {...props}>
    <Gauge value={props.value} orientation={props.orientation} />
  </ChartFrame>
);

export interface FunnelChartProps extends ChartFrameProps {
  data: readonly { label: string; value: number }[];
}

export const FunnelChart = (props: FunnelChartProps) => (
  <ChartFrame {...props} empty={props.data.length === 0}>
    <Funnel data={[...props.data]} />
  </ChartFrame>
);

export interface RingChartProps extends ChartFrameProps {
  data: readonly { label: string; value: number; maxValue: number }[];
}

export const RingChart = (props: RingChartProps) => (
  <ChartFrame {...props} empty={props.data.length === 0}>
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

  const series = resolveChartSeries(props.series).map(
    ({ key, label, color }) => ({ dataKey: key, label, color })
  );

  return (
    <ChartFrame {...props} empty={props.data.length === 0}>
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
