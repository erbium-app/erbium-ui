import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type { ComponentProps } from "react";

import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

import { badgeTones } from "./badge";
import { Button } from "./button";
import { Icon } from "./icon";
import { Truncate } from "./truncate";

const sizes = {
  xs: "min-h-control-xs gap-joined px-1.5 text-metadata [--chip-media:--spacing(3)]",
  sm: "min-h-control-xs px-2 text-control-sm [--chip-media:--spacing(3.5)]",
  default: "min-h-6 px-2 text-control [--chip-media:--spacing(4)]",
  lg: "min-h-control px-control-inset text-control [--chip-media:--spacing(5)]",
};

type ChipVariant = keyof typeof badgeTones | "soft" | "subtle";

interface ChipProps extends useRender.ComponentProps<"span"> {
  size?: keyof typeof sizes;
  radius?: "rounded" | "pill";
  variant?: ChipVariant;
}

const Chip = ({
  className,
  render,
  variant = "secondary",
  size = "default",
  radius = "rounded",
  ...props
}: ChipProps) => {
  const tone = variant === "soft" || variant === "subtle" ? "ghost" : variant;

  return useRender({
    render,
    defaultTagName: "span",
    state: { slot: "chip", size, radius, variant },
    props: mergeProps<"span">(
      {
        ...skeletonBlock,
        className: cn(
          badgeTones[tone],
          "group/chip inline-flex w-fit max-w-[min(100%,12rem)] min-w-0 shrink items-center justify-start gap-tight overflow-visible border-0 px-2 align-middle whitespace-nowrap transition-colors has-data-[slot=chip-remove]:pe-0 has-data-[slot=chip-trigger]:px-0",
          sizes[size],
          radius === "pill" ? "rounded-full" : "rounded-md",
          variant === "soft" && "bg-accent-selected text-link",
          variant === "subtle" && "text-muted-foreground hover:bg-accent",
          className
        ),
      },
      props
    ),
  });
};

/** The main action when a chip also has an independent remove button. */
const ChipTrigger = ({ className, ...props }: ButtonPrimitive.Props) => (
  <ButtonPrimitive
    data-slot="chip-trigger"
    className={cn(
      "inline-flex min-w-0 flex-1 items-center gap-tight self-stretch rounded-[inherit] px-2 focus-inset",
      className
    )}
    {...props}
  />
);

const ChipMedia = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="chip-media"
    className={cn(
      "inline-flex size-(--chip-media) shrink-0 items-center justify-center overflow-hidden rounded-sm *:size-full *:object-cover",
      className
    )}
    {...props}
  />
);

const ChipIndicator = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="chip-indicator"
    className={cn("size-1.5 shrink-0 rounded-full bg-current", className)}
    {...props}
  />
);

const ChipLabel = ({
  variant = "fade",
  tooltip = true,
  ...props
}: ComponentProps<typeof Truncate>) => (
  <Truncate
    data-slot="chip-label"
    variant={variant}
    tooltip={tooltip}
    {...props}
  />
);

interface ChipRemoveProps extends ComponentProps<typeof Button> {
  visibility?: "always" | "hover";
}

const ChipRemove = ({
  className,
  visibility = "always",
  children,
  ...props
}: ChipRemoveProps) => (
  <Button
    data-slot="chip-remove"
    data-visibility={visibility}
    variant="ghost"
    size="icon-xs"
    className={cn(
      "-ms-0.5 shrink-0 rounded-full opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none",
      visibility === "hover" &&
        "hover-capable:opacity-0 hover-capable:group-focus-within/chip:opacity-100 hover-capable:group-hover/chip:opacity-100",
      className
    )}
    {...props}
  >
    {children ?? <Icon name="x" className="pointer-events-none" />}
  </Button>
);

export { Chip, ChipIndicator, ChipLabel, ChipMedia, ChipRemove, ChipTrigger };

export type { ChipProps, ChipRemoveProps, ChipVariant };
