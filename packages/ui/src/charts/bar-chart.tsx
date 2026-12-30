import { BarChart as Primitive } from "@erbium-ui/react/chart";
import type { BarChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const BarChart = <I extends string, K extends string>(
  props: BarChartProps<I, K>
) => (
  <Primitive
    {...props}
    data-slot="bar-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { BarChartProps } from "@erbium-ui/react/chart";
