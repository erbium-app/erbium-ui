import { WaterfallChart as Primitive } from "@erbium-ui/react/chart";
import type { WaterfallChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const WaterfallChart = (props: WaterfallChartProps) => (
  <Primitive
    {...props}
    data-slot="waterfall-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { WaterfallChartProps } from "@erbium-ui/react/chart";
