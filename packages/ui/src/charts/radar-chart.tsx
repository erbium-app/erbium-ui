import { RadarChart as Primitive } from "@erbium-ui/react/chart";
import type { RadarChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const RadarChart = <I extends string, K extends string>(
  props: RadarChartProps<I, K>
) => (
  <Primitive
    {...props}
    data-slot="radar-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { RadarChartProps } from "@erbium-ui/react/chart";
