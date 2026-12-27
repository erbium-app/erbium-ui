import { Trace as Primitive } from "@erbium-ui/react-native/trace";
import type {
  TraceItemProps as ItemProps,
  TraceRootProps,
} from "@erbium-ui/react-native/trace";

import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

type TraceProps = Styled<TraceRootProps>;

type TraceItemProps = Styled<ItemProps>;

const Trace = ({ className, ...props }: TraceProps) => (
  <Primitive.Root {...props} className={cn("gap-related", className)} />
);

const TraceItem = ({ className, row, ...props }: TraceItemProps) => (
  <Primitive.Item
    {...props}
    row={row}
    className={cn(
      "text-caption text-muted-foreground",
      row.status === "failed" && "text-error",
      className
    )}
  />
);

export { Trace, TraceItem };

export type { TraceProps, TraceItemProps };
