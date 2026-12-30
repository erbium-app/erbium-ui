import { BoxPlotChart as Primitive } from "@erbium-ui/react/chart";
import type { BoxPlotChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const BoxPlotChart = (props: BoxPlotChartProps) => (
  <Primitive
    {...props}
    data-slot="box-plot-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { BoxPlotChartProps } from "@erbium-ui/react/chart";
