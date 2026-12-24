import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import type * as React from "react";

import { choiceInFocusedCardClassName } from "#classes/choice";
import { switchVariants } from "#classes/switch";
import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

const switchIconClassName =
  "pointer-events-none absolute inset-y-0 grid w-[calc(100%-var(--switch-thumb))] place-content-center transition-[scale,opacity] duration-200 ease-out motion-reduce:transition-none [&_svg]:size-2.25 group-data-[size=sm]/switch:[&_svg]:size-1.75";

/** The knob. Put an icon inside to show it in both states. */
const SwitchThumb = ({
  className,
  children,
  ...props
}: SwitchPrimitive.Thumb.Props) => (
  /* The thumb springs across the track and stretches toward the center while pressed;
     100cqw is the track's inner width. */
  <SwitchPrimitive.Thumb
    data-slot="switch-thumb"
    className={cn(
      "pointer-events-none relative z-10 block h-(--switch-thumb) w-[calc(var(--switch-thumb)*var(--switch-thumb-stretch,1))] rounded-full surface-knob transition-[translate,width] duration-200 ease-ui-bounce motion-reduce:transition-none data-checked:translate-x-[calc(100cqw-100%)] rtl:data-checked:-translate-x-[calc(100cqw-100%)]",
      className
    )}
    {...props}
  >
    {children === undefined ? null : (
      <span
        aria-hidden
        data-slot="switch-thumb-icon"
        className="absolute inset-0 grid place-content-center text-muted-foreground [&_svg]:size-2.25 group-data-[size=sm]/switch:[&_svg]:size-1.75"
      >
        {children}
      </span>
    )}
  </SwitchPrimitive.Thumb>
);

/** An icon on the track's start side, shown while the switch is on. */
const SwitchStartIcon = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    aria-hidden
    data-slot="switch-start-icon"
    className={cn(
      switchIconClassName,
      "inset-s-0 scale-0 text-selection-foreground opacity-0 group-data-checked/switch:scale-100 group-data-checked/switch:opacity-100",
      className
    )}
    {...props}
  />
);

/** An icon on the track's end side, shown while the switch is off. */
const SwitchEndIcon = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    aria-hidden
    data-slot="switch-end-icon"
    className={cn(
      switchIconClassName,
      "inset-e-0 scale-0 text-muted-foreground opacity-0 group-data-unchecked/switch:scale-100 group-data-unchecked/switch:opacity-100",
      className
    )}
    {...props}
  />
);

/** Renders its thumb. To add icons, compose them as children along with `SwitchThumb`. */
const Switch = ({
  className,
  size = "default",
  children,
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default";
}) => (
  <SwitchPrimitive.Root
    data-slot="switch"
    {...skeletonBlock}
    data-choice=""
    data-size={size}
    className={cn(
      "peer group/switch @container touch-target relative inline-flex shrink-0 items-center rounded-full border surface-control px-px transition-button outline-none after:absolute not-pointer-coarse:after:-inset-x-3 not-pointer-coarse:after:-inset-y-2 not-data-disabled:not-data-readonly:active:[--switch-thumb-stretch:1.2] motion-reduce:transition-none data-checked:surface-fill-selection data-disabled:cursor-not-allowed data-disabled:opacity-50",
      switchVariants({ size }),
      choiceInFocusedCardClassName,
      className
    )}
    {...props}
  >
    {children ?? <SwitchThumb />}
  </SwitchPrimitive.Root>
);

export { Switch, SwitchEndIcon, SwitchStartIcon, SwitchThumb };
