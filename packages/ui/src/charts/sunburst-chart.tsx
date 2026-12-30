import { SunburstChart as Primitive } from "@erbium-ui/react/chart";
import type { SunburstChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const SunburstChart = (props: SunburstChartProps) => (
  <Primitive
    {...props}
    data-slot="sunburst-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { SunburstChartProps } from "@erbium-ui/react/chart";
