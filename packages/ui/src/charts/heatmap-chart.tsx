import { HeatmapChart as Primitive } from "@erbium-ui/react/chart";
import type { HeatmapChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const HeatmapChart = <
  X extends string,
  Y extends string,
  V extends string,
>(
  props: HeatmapChartProps<X, Y, V>
) => (
  <Primitive
    {...props}
    data-slot="heatmap-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { HeatmapChartProps } from "@erbium-ui/react/chart";
