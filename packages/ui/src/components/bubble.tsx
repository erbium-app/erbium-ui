import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "#lib/utils";

const BubbleGroup = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="bubble-group"
    className={cn("flex min-w-0 flex-col gap-related", className)}
    {...props}
  />
);

const bubbleVariants = cva(
  "group/bubble relative flex w-fit max-w-[80%] min-w-0 flex-col gap-tight group-data-[align=end]/message:self-end data-[align=end]:self-end data-[variant=ghost]:max-w-full",
  {
    defaultVariants: {
      variant: "default",
    },
    variants: {
      variant: {
        default:
          "*:data-[slot=bubble-content]:bg-primary *:data-[slot=bubble-content]:text-primary-foreground *:data-[slot=bubble-content]:[--link:currentcolor]",
        error:
          "*:data-[slot=bubble-content]:bg-error-soft *:data-[slot=bubble-content]:text-error-soft-foreground *:data-[slot=bubble-content]:[--link:currentcolor]",
        ghost:
          "border-none *:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0",
        muted: "*:data-[slot=bubble-content]:bg-muted",
        outline:
          "*:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:bg-background",
        secondary:
          "*:data-[slot=bubble-content]:bg-secondary *:data-[slot=bubble-content]:text-secondary-foreground",
        tinted:
          "*:data-[slot=bubble-content]:bg-accent *:data-[slot=bubble-content]:text-accent-foreground",
      },
    },
  }
);

const Bubble = ({
  variant = "default",
  align = "start",
  className,
  ...props
}: React.ComponentProps<"div"> &
  VariantProps<typeof bubbleVariants> & {
    align?: "start" | "end";
  }) => (
  <div
    data-slot="bubble"
    data-variant={variant}
    data-align={align}
    className={cn(bubbleVariants({ variant }), className)}
    {...props}
  />
);

const BubbleContent = ({
  className,
  render,
  ...props
}: useRender.ComponentProps<"div">) =>
  useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        className: cn(
          "w-fit max-w-full min-w-0 overflow-hidden rounded-xl border surface-flat border-transparent px-3 py-2 text-body wrap-break-word group-data-[align=end]/bubble:self-end [button]:text-start [button,a]:transition-colors [button,a]:outline-none",
          className
        ),
      },
      props
    ),
    state: {
      slot: "bubble-content",
    },
    render,
  });

const bubbleReactionsVariants = cva(
  "absolute z-10 flex w-fit shrink-0 items-center justify-center gap-tight rounded-full bg-muted px-1.5 py-0.5 text-caption ring-3 ring-card has-[button]:p-0",
  {
    defaultVariants: {
      align: "end",
      side: "bottom",
    },
    variants: {
      align: {
        end: "inset-e-3",
        start: "inset-s-3",
      },
      side: {
        bottom: "bottom-0 translate-y-3/4",
        top: "top-0 -translate-y-3/4",
      },
    },
  }
);

const BubbleReactions = ({
  side = "bottom",
  align = "end",
  className,
  ...props
}: React.ComponentProps<"div"> & {
  align?: "start" | "end";
  side?: "top" | "bottom";
}) => (
  <div
    data-slot="bubble-reactions"
    data-align={align}
    data-side={side}
    className={cn(bubbleReactionsVariants({ align, side }), className)}
    {...props}
  />
);

export { BubbleGroup, Bubble, BubbleContent, BubbleReactions };
