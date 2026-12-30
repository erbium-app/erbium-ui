import { CandlestickChart as Primitive } from "@erbium-ui/react/chart";
import type { CandlestickChartProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const CandlestickChart = (props: CandlestickChartProps) => (
  <Primitive
    {...props}
    data-slot="candlestick-chart"
    className={cn("erbium-chart", props.className)}
  />
);

export type { CandlestickChartProps } from "@erbium-ui/react/chart";
