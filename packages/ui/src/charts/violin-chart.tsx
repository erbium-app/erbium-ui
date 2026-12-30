import { ViolinChart as Primitive } from "@erbium-ui/react/chart";
import type { ViolinChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ViolinChart = (props: ViolinChartProps) => (
  <Primitive
    {...props}
    data-slot="violin-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { ViolinChartProps } from "@erbium-ui/react/chart";
