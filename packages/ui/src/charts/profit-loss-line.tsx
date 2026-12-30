import { ProfitLossLine as Primitive } from "@erbium-ui/react/chart";
import type { ProfitLossLineProps } from "@erbium-ui/react/chart";

import { cn } from "#lib/utils";

export const ProfitLossLine = <I extends string, K extends string>(
  props: ProfitLossLineProps<I, K>
) => (
  <Primitive
    {...props}
    data-slot="profit-loss-line"
    className={cn("erbium-chart", props.className)}
  />
);

export type { ProfitLossLineProps } from "@erbium-ui/react/chart";
