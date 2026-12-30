import { RadialChart as Primitive } from "@erbium-ui/react/chart";
import type { RadialChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const RadialChart = (props: RadialChartProps) => (
  <Primitive
    {...props}
    data-slot="radial-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { RadialChartProps } from "@erbium-ui/react/chart";
