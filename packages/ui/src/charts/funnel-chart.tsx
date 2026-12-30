import { FunnelChart as Primitive } from "@erbium-ui/react/chart";
import type { FunnelChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const FunnelChart = (props: FunnelChartProps) => (
  <Primitive
    {...props}
    data-slot="funnel-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { FunnelChartProps } from "@erbium-ui/react/chart";
