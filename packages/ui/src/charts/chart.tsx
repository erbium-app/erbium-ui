import { Chart as Primitive } from "@erbium-ui/react/chart";
import type { ChartRootProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ChartRoot = (props: ChartRootProps) => (
  <Primitive.Frame
    {...props}
    className={cn("erbium-chart", props.className)}
    data-slot="chart"
  />
);

export const ChartLegend = Primitive.Legend;
export const Chart = { ...Primitive, Frame: ChartRoot };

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
