import { ChoroplethChart as Primitive } from "@erbium-ui/react/chart";
import type { ChoroplethChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ChoroplethChart = (props: ChoroplethChartProps) => (
  <Primitive
    {...props}
    data-slot="choropleth-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { ChoroplethChartProps } from "@erbium-ui/react/chart";
