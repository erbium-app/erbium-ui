import { ComposedChart as Primitive } from "@erbium-ui/react/chart";
import type { ComposedChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ComposedChart = <I extends string, K extends string>(
  props: ComposedChartProps<I, K>
) => (
  <Primitive
    {...props}
    data-slot="composed-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { ComposedChartProps } from "@erbium-ui/react/chart";
