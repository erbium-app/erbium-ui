import { LineChart as Primitive } from "@erbium-ui/react/chart";
import type { LineChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const LineChart = <I extends string, K extends string>(
  props: LineChartProps<I, K>
) => (
  <Primitive
    {...props}
    data-slot="line-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { LineChartProps } from "@erbium-ui/react/chart";
