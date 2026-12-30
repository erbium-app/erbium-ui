import { Chart as Primitive } from "@erbium-ui/react/chart";
import type {
  ChartRootProps,
  ChartCompositionProps,
} from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ChartRoot = (props: ChartRootProps) => (
  <Primitive.Frame
    {...props}
    className={cn("erbium-chart", props.className)}
    data-slot="chart"
  />
);

export const ChartLegend = Primitive.Legend;

const Root = <I extends string>(props: ChartCompositionProps<I>) => (
  <Primitive.Root
    {...props}
    className={cn("erbium-chart", props.className)}
    data-slot="chart"
  />
);

export const Chart = { ...Primitive, Root, Frame: ChartRoot };

export {
  chartNumberFormat,
  formatChartIndex,
  resolveChartSeries,
  useChartSeries,
} from "@erbium-ui/react/chart";

export type {
  ChartValue,
  ChartSeries,
  ChartFrameProps,
  ChartRootProps,
  ChartFormat,
  ChartCurve,
  ChartIndexType,
  ChartLegendProps,
  ResolvedChartSeries,
} from "@erbium-ui/react/chart";
