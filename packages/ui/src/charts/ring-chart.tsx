import { RingChart as Primitive } from "@erbium-ui/react/chart";
import type { RingChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const RingChart = (props: RingChartProps) => (
  <Primitive
    {...props}
    data-slot="ring-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { RingChartProps } from "@erbium-ui/react/chart";
