import { ScatterChart as Primitive } from "@erbium-ui/react/chart";
import type { ScatterChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ScatterChart = <
  X extends string,
  Y extends string,
  G extends string,
>(
  props: ScatterChartProps<X, Y, G>
) => (
  <Primitive
    {...props}
    data-slot="scatter-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { ScatterChartProps } from "@erbium-ui/react/chart";
