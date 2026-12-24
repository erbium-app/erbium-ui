import * as React from "react";

import { MessageContext } from "#lib/message-context";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";

const variants = {
  default: { className: "bg-primary text-primary-foreground" },
  error: { className: "bg-error-soft text-error-soft-foreground" },
  ghost: { className: "text-foreground" },
  muted: { className: "bg-muted text-foreground" },
  outline: { className: "border border-border bg-background text-foreground" },
  secondary: { className: "bg-secondary text-secondary-foreground" },
  tinted: { className: "bg-accent text-accent-foreground" },
};

type BubbleVariant = keyof typeof variants;

const BubbleContext = React.createContext<{
  align: "end" | "start";
  variant: BubbleVariant;
}>({ align: "start", variant: "default" });

const BubbleGroup = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("gap-related", className)} />
);

interface BubbleProps extends BoxProps {
  /** Which side the bubble stands on. It follows the `Message` around it. */
  align?: "end" | "start" | undefined;
  variant?: BubbleVariant | undefined;
}

/** One piece of a conversation. */
const Bubble = ({
  align: alignProp,
  className,
  variant = "default",
  ...props
}: BubbleProps) => {
  const message = React.useContext(MessageContext);
  const align = alignProp ?? message?.align ?? "start";
  const holdBubble = message?.holdBubble;

  React.useLayoutEffect(
    () => holdBubble?.(variant === "ghost" ? "ghost" : "filled"),
    [holdBubble, variant]
  );

  const context = React.useMemo(() => ({ align, variant }), [align, variant]);

  return (
    <BubbleContext.Provider value={context}>
      <Box
        {...props}
        className={cn(
          "gap-tight",
          variant === "ghost" ? "max-w-full" : "max-w-[80%]",
          align === "end" ? "self-end" : "self-start",
          className
        )}
      />
    </BubbleContext.Provider>
  );
};

const BubbleContent = ({ className, ...props }: BoxProps) => {
  const { align, variant } = React.useContext(BubbleContext);

  return (
    <Box
      {...props}
      className={cn(
        "overflow-hidden text-body",
        variant !== "ghost" && "rounded-xl px-3 py-2",
        align === "end" ? "self-end" : "self-start",
        variants[variant].className,
        className
      )}
    />
  );
};

interface BubbleReactionsProps extends BoxProps {
  align?: "end" | "start" | undefined;
  side?: "bottom" | "top" | undefined;
}

/** Reactions that straddle the bubble's edge. */
const BubbleReactions = ({
  align = "end",
  className,
  side = "bottom",
  ...props
}: BubbleReactionsProps) => (
  <Box
    {...props}
    className={cn(
      "absolute z-10 flex-row items-center justify-center gap-tight rounded-full border-2 border-background bg-muted px-1.5 text-caption",
      align === "end" ? "inset-e-3" : "inset-s-3",
      side === "bottom" ? "-bottom-4.5" : "-top-4.5",
      className
    )}
  />
);

export { Bubble, BubbleContent, BubbleGroup, BubbleReactions };

export type { BubbleProps, BubbleReactionsProps, BubbleVariant };
