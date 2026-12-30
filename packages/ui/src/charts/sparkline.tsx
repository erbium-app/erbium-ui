import { Sparkline as Primitive } from "@erbium-ui/react/chart";
import type { SparklineProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const Sparkline = (props: SparklineProps) => (
  <Primitive
    {...props}
    data-slot="sparkline"
    className={cn("erbium-chart", props.className)}
  />
);

export type { SparklineProps } from "@erbium-ui/react/chart";
