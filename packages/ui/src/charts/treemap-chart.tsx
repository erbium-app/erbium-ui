import { TreemapChart as Primitive } from "@erbium-ui/react/chart";
import type { TreemapChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const TreemapChart = (props: TreemapChartProps) => (
  <Primitive
    {...props}
    data-slot="treemap-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { TreemapChartProps } from "@erbium-ui/react/chart";
