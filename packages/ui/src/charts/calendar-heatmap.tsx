import { CalendarHeatmap as Primitive } from "@erbium-ui/react/chart";
import type { CalendarHeatmapProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const CalendarHeatmap = (props: CalendarHeatmapProps) => (
  <Primitive
    {...props}
    data-slot="calendar-heatmap"
    className={cn("erbium-chart", props.className)}
  />
);

export type { CalendarHeatmapProps } from "@erbium-ui/react/chart";
