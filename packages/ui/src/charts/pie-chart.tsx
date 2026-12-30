import { PieChart as Primitive } from "@erbium-ui/react/chart";
import type { PieChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const PieChart = <I extends string, V extends string>(
  props: PieChartProps<I, V>
) => (
  <Primitive
    {...props}
    data-slot="pie-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { PieChartProps } from "@erbium-ui/react/chart";
