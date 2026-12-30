import { GanttChart as Primitive } from "@erbium-ui/react/chart";
import type { GanttChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const GanttChart = (props: GanttChartProps) => (
  <Primitive
    {...props}
    data-slot="gantt-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { GanttChartProps } from "@erbium-ui/react/chart";
