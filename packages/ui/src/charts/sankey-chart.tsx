import { SankeyChart as Primitive } from "@erbium-ui/react/chart";
import type { SankeyChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const SankeyChart = (props: SankeyChartProps) => (
  <Primitive
    {...props}
    data-slot="sankey-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { SankeyChartProps } from "@erbium-ui/react/chart";
