import { GlobeChart as Primitive } from "@erbium-ui/react/chart";
import type { GlobeChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const GlobeChart = (props: GlobeChartProps) => (
  <Primitive
    {...props}
    data-slot="globe-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { GlobeChartProps } from "@erbium-ui/react/chart";
