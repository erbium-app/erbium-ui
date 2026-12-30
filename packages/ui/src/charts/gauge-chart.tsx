import { GaugeChart as Primitive } from "@erbium-ui/react/chart";
import type { GaugeChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const GaugeChart = (props: GaugeChartProps) => (
  <Primitive
    {...props}
    data-slot="gauge-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { GaugeChartProps } from "@erbium-ui/react/chart";
