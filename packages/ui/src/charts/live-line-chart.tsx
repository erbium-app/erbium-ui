import { LiveLineChart as Primitive } from "@erbium-ui/react/chart";
import type { LiveLineChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const LiveLineChart = (props: LiveLineChartProps) => (
  <Primitive
    {...props}
    data-slot="live-line-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { LiveLineChartProps } from "@erbium-ui/react/chart";
