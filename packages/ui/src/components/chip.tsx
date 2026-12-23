import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";
import type { ComponentProps } from "react";

import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

import { badgeTones } from "./badge";
import { Button } from "./button";
import { Icon } from "./icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { Truncate } from "./truncate";

const sizes = {
  xs: "min-h-control-xs gap-joined px-1.5 text-metadata [--chip-cover:calc(var(--control-height-embedded)-(--spacing(1.5)))] [--chip-media:--spacing(3)]",
  sm: "min-h-control-xs px-2 text-control-sm [--chip-cover:calc(var(--control-height-embedded)-(--spacing(2)))] [--chip-media:--spacing(3.5)]",
  default:
    "min-h-control-sm px-2 text-control-sm [--chip-cover:calc(var(--control-height-embedded)-(--spacing(1.5)))] [--chip-media:--spacing(3.5)]",
  lg: "min-h-control gap-related px-2 text-control-sm [--chip-cover:calc(var(--control-height-embedded)-(--spacing(1)))] [--chip-media:--spacing(4)]",
};

/* A chip is an object, so it has no status tones: state a status with a `Badge`. */
type ChipVariant =
  | Exclude<
      keyof typeof badgeTones,
      "error" | "info" | "success" | "warning" | `ghost-${string}`
    >
  | "soft"
  | "subtle";

/** The id of a chip's label, which describes its remove button. */
const ChipLabelContext = React.createContext<string | undefined>(undefined);

interface ChipProps extends useRender.ComponentProps<"span"> {
  size?: keyof typeof sizes;
  variant?: ChipVariant;
  /** Keeps a `visibility="hover"` remove button shown, such as on the current page. */
  revealed?: boolean;
}

const Chip = ({
  className,
  render,
  variant = "outline",
  size = "default",
  revealed = false,
  ...props
}: ChipProps) => {
  const tone = variant === "subtle" ? "ghost" : variant;
  const labelId = React.useId();

  const chip = useRender({
    render,
    defaultTagName: "span",
    state: { slot: "chip", size, variant, revealed },
    props: mergeProps<"span">(
      {
        ...skeletonBlock,
        className: cn(
          tone === "soft" ? "bg-current/10 text-link" : badgeTones[tone],
          "group/chip relative inline-flex w-fit max-w-[min(100%,12rem)] min-w-0 shrink items-center justify-start gap-tight overflow-visible rounded-md border-0 px-2 align-middle whitespace-nowrap transition-colors has-data-[slot=chip-remove]:pe-0 has-data-[slot=chip-trigger]:px-0",
          sizes[size],
          // A hover remove button lies over the end, so the label keeps the chip's padding. A
          // trigger brings that padding itself.
          size === "xs"
            ? "hover-capable:not-has-data-[slot=chip-trigger]:has-data-[visibility=hover]:pe-1.5"
            : "hover-capable:not-has-data-[slot=chip-trigger]:has-data-[visibility=hover]:pe-2",
          variant === "subtle" && "text-muted-foreground hover:bg-accent",
          className
        ),
      },
      props
    ),
  });

  return <ChipLabelContext value={labelId}>{chip}</ChipLabelContext>;
};

/** The main action when a chip also has an independent remove button. */
const ChipTrigger = ({ className, ...props }: ButtonPrimitive.Props) => (
  <ButtonPrimitive
    data-slot="chip-trigger"
    className={cn(
      "inline-flex min-w-0 flex-1 items-center gap-tight self-stretch rounded-[inherit] px-2 focus-inset group-has-data-[slot=chip-remove]/chip:pe-1 group-data-[size=lg]/chip:gap-related hover-capable:group-has-data-[visibility=hover]/chip:pe-2 hover-capable:group-data-[size=xs]/chip:group-has-data-[visibility=hover]/chip:pe-1.5",
      className
    )}
    {...props}
  />
);

const ChipMedia = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    data-slot="chip-media"
    className={cn(
      "inline-flex size-(--chip-media) shrink-0 items-center justify-center *:size-full *:object-cover [&>img]:rounded-sm",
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

/*
 * Beside a hover remove button the label fills the chip, so its end is where the button lands:
 * while that shows, the text fades out before it. Nothing is resized, so nothing moves.
 */
const ChipLabel = ({
  className,
  id,
  variant = "fade",
  tooltip = true,
  ...props
}: ComponentProps<typeof Truncate>) => {
  const labelId = React.use(ChipLabelContext);

  return (
    <Truncate
      id={id ?? labelId}
      data-slot="chip-label"
      variant={variant}
      tooltip={tooltip}
      className={cn(
        "group-has-data-[visibility=hover]/chip:min-w-10 group-has-data-[visibility=hover]/chip:flex-1 hover-capable:chip-revealed:truncate-fade hover-capable:chip-revealed:[--truncate-fade-inset:var(--chip-cover)] hover-capable:chip-revealed:[--truncate-fade-size:1rem]",
        className
      )}
      {...props}
    />
  );
};

interface ChipRemoveProps extends ComponentProps<typeof Button> {
  visibility?: "always" | "hover";
  /**
   * The word for the action, such as "Remove" or "Close", shown in the button's tooltip. It also
   * names the button unless `aria-label` is more specific.
   */
  label?: string;
}

/*
 * `always` sits after the label. `hover` lies over the chip's end and shows under the pointer,
 * with keyboard focus or on a `revealed` chip; touch devices have no hover, so it stays `always`.
 */
// Match the trailing inset to the space above and below the embedded control.
const ChipRemove = ({
  className,
  visibility = "always",
  label = "Remove",
  "aria-label": ariaLabel,
  children,
  ...props
}: ChipRemoveProps) => {
  const labelId = React.use(ChipLabelContext);

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            data-slot="chip-remove"
            data-visibility={visibility}
            variant="ghost"
            size="icon-xs"
            aria-label={ariaLabel ?? label}
            // A name of its own already says which chip.
            aria-describedby={ariaLabel === undefined ? labelId : undefined}
            className={cn(
              "shrink-0 self-center rounded-md opacity-70 transition-opacity group-data-[size=default]/chip:me-0.5 group-data-[size=lg]/chip:me-1 hover:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none",
              visibility === "hover" &&
                "hover-capable:absolute hover-capable:inset-y-0 hover-capable:inset-e-0 hover-capable:my-auto hover-capable:opacity-0 hover-capable:chip-revealed:opacity-100",
              className
            )}
            {...props}
          >
            {children ?? (
              <Icon
                name="x"
                className="pointer-events-none size-control-icon-sm group-data-[size=lg]/chip:size-control-icon"
              />
            )}
          </Button>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
};

export { Chip, ChipIndicator, ChipLabel, ChipMedia, ChipRemove, ChipTrigger };

export type { ChipProps, ChipRemoveProps, ChipVariant };
