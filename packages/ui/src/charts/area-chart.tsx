import { AreaChart as Primitive } from "@erbium-ui/react/chart";
import type { AreaChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const AreaChart = <I extends string, K extends string>(
  props: AreaChartProps<I, K>
) => (
  <Primitive
    {...props}
    data-slot="area-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { AreaChartProps } from "@erbium-ui/react/chart";
