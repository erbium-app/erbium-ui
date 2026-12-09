import { Combobox as ComboboxPrimitive } from "@base-ui/react";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";

import { searchInputClassName } from "../classes/menu-search";
import { focusSearchInput } from "../lib/focus-search-input";
import { useShake } from "../lib/shake";
import { skeletonBlock } from "../lib/skeleton-hints";
import { cn } from "../lib/utils";
import type { badgeVariants } from "./badge";
import { Badge } from "./badge";
import { Button } from "./button";
import { Icon } from "./icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "./input-group";
import { ScrollArea } from "./scroll-area";
import { Separator } from "./separator";
import { RotatingChevron } from "./stateful-icon";
import { Truncate } from "./truncate";

const Combobox = ComboboxPrimitive.Root;

const createComboboxItems = ComboboxPrimitive.createItems;

const ComboboxValue = ({ ...props }: ComboboxPrimitive.Value.Props) => (
  <ComboboxPrimitive.Value data-slot="combobox-value" {...props} />
);

const ComboboxTrigger = ({
  className,
  children,
  ...props
}: ComboboxPrimitive.Trigger.Props) => (
  <ComboboxPrimitive.Trigger
    data-slot="combobox-trigger"
    {...skeletonBlock}
    className={cn(
      "group/combobox-trigger group/disclosure [&_svg:not([class*='size-'])]:size-control-icon",
      className
    )}
    {...props}
  >
    {children}
    <RotatingChevron className="pointer-events-none size-control-icon text-muted-foreground" />
  </ComboboxPrimitive.Trigger>
);

const ComboboxClear = ({
  className,
  ...props
}: ComboboxPrimitive.Clear.Props) => (
  <ComboboxPrimitive.Clear
    data-slot="combobox-clear"
    render={<InputGroupButton variant="ghost" size="icon-xs" />}
    className={cn(className)}
    {...props}
  >
    <Icon name="x" className="pointer-events-none" />
  </ComboboxPrimitive.Clear>
);

/**
 * A combobox field. Base UI's input group makes the whole group the press target: a press
 * anywhere outside its buttons focuses the input and opens the popup, and the group carries the
 * open, disabled, and read-only state. The group is the one surface, so it shows hover, press,
 * and open as a whole; the chevron is part of it, not a button of its own.
 */
const ComboboxInput = ({
  className,
  children,
  disabled = false,
  showTrigger = true,
  showClear = false,
  ...props
}: ComboboxPrimitive.Input.Props & {
  showTrigger?: boolean;
  showClear?: boolean;
}) => (
  <ComboboxPrimitive.InputGroup
    render={<InputGroup />}
    className={cn("w-auto", className)}
  >
    <ComboboxPrimitive.Input
      render={<InputGroupInput disabled={disabled} />}
      {...props}
    />
    <InputGroupAddon align="inline-end">
      {showTrigger && (
        <ComboboxTrigger
          className="flex size-control-xs items-center justify-center outline-none group-has-data-[slot=combobox-clear]/input-group:hidden"
          disabled={disabled}
        />
      )}
      {showClear && <ComboboxClear disabled={disabled} />}
    </InputGroupAddon>
    {children}
  </ComboboxPrimitive.InputGroup>
);

const ComboboxSearchInput = ({
  className,
  ...props
}: ComboboxPrimitive.Input.Props) => (
  <div data-slot="combobox-search-input-wrapper">
    <div
      className="flex embedded-input-row items-center"
      onPointerDown={(event) => {
        focusSearchInput(event.currentTarget, event);
      }}
    >
      <Icon
        name="search-01"
        aria-hidden="true"
        className="size-control-icon shrink-0 text-muted-foreground"
      />
      <ComboboxPrimitive.Input
        data-slot="combobox-search-input"
        className={cn(searchInputClassName, className)}
        {...props}
      />
    </div>
    <Separator variant="full" />
  </div>
);

const ComboboxContent = ({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  container,
  ...props
}: ComboboxPrimitive.Popup.Props &
  Pick<
    ComboboxPrimitive.Positioner.Props,
    "side" | "align" | "sideOffset" | "alignOffset" | "anchor"
  > &
  Pick<ComboboxPrimitive.Portal.Props, "container">) => (
  <ComboboxPrimitive.Portal container={container}>
    <ComboboxPrimitive.Positioner
      side={side}
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      anchor={anchor}
      className="isolate z-50"
    >
      <ComboboxPrimitive.Popup
        data-slot="combobox-content"
        data-chips={!!anchor}
        className={cn(
          "group/combobox-content relative flex max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-[calc(var(--anchor-width)+(--spacing(7)))] origin-(--transform-origin) flex-col overflow-hidden rounded-lg surface-overlay text-popover-foreground duration-100 data-[chips=true]:min-w-(--anchor-width) data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-start-2 data-[side=inline-start]:slide-in-from-end-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className
        )}
        {...props}
      />
    </ComboboxPrimitive.Positioner>
  </ComboboxPrimitive.Portal>
);

const ComboboxList = ({
  className,
  children,
  ...props
}: ComboboxPrimitive.List.Props) => (
  <ScrollArea
    className="flex max-h-72 min-h-0 flex-col overflow-hidden overscroll-contain"
    fade="vertical"
    scrollbar="thin"
    viewportClassName="min-h-0 max-h-72 flex-1 overflow-x-hidden! scroll-py-1"
  >
    <ComboboxPrimitive.List
      data-slot="combobox-list"
      className={cn(
        "p-1 outline-none in-data-has-overflow-y:pe-3 data-empty:p-0",
        className
      )}
      {...props}
    >
      {children}
    </ComboboxPrimitive.List>
  </ScrollArea>
);

const ComboboxItem = ({
  className,
  children,
  ...props
}: ComboboxPrimitive.Item.Props) => (
  <ComboboxPrimitive.Item
    data-slot="combobox-item"
    className={cn(
      "relative flex row-size w-full cursor-default items-center rounded-md pe-8 text-control-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground not-data-[variant=error]:data-highlighted:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-control-icon",
      className
    )}
    {...props}
  >
    {children}
    <ComboboxPrimitive.ItemIndicator
      render={
        <span className="pointer-events-none absolute inset-e-2 flex size-control-icon items-center justify-center" />
      }
    >
      <Icon name="check" className="pointer-events-none" />
    </ComboboxPrimitive.ItemIndicator>
  </ComboboxPrimitive.Item>
);

const ComboboxGroup = ({
  className,
  ...props
}: ComboboxPrimitive.Group.Props) => (
  <ComboboxPrimitive.Group
    data-slot="combobox-group"
    className={cn(className)}
    {...props}
  />
);

const ComboboxLabel = ({
  className,
  ...props
}: ComboboxPrimitive.GroupLabel.Props) => (
  <ComboboxPrimitive.GroupLabel
    data-slot="combobox-label"
    className={cn(
      "px-2 py-1.5 text-control-sm text-muted-foreground",
      className
    )}
    {...props}
  />
);

const ComboboxCollection = ({
  ...props
}: ComboboxPrimitive.Collection.Props) => (
  <ComboboxPrimitive.Collection data-slot="combobox-collection" {...props} />
);

const ComboboxEmpty = ({
  className,
  ...props
}: ComboboxPrimitive.Empty.Props) => (
  <ComboboxPrimitive.Empty
    data-slot="combobox-empty"
    className={cn(
      "w-full text-center text-control text-muted-foreground not-empty:py-2 empty:py-0",
      className
    )}
    {...props}
  />
);

/** Keep mounted and update its children so async changes are announced consistently. */
const ComboboxStatus = ({
  className,
  ...props
}: ComboboxPrimitive.Status.Props) => (
  <ComboboxPrimitive.Status
    data-slot="combobox-status"
    className={cn(
      "px-3 py-2 text-control-sm text-muted-foreground empty:m-0 empty:p-0",
      className
    )}
    {...props}
  />
);

const ComboboxSeparator = ({
  className,
  ...props
}: ComboboxPrimitive.Separator.Props) => (
  <ComboboxPrimitive.Separator
    data-slot="combobox-separator"
    className={cn("-mx-1 my-1", className)}
    render={<Separator />}
    {...props}
  />
);

/**
 * The field that holds the chips and their input. It wraps onto new rows as chips are added,
 * up to `--combobox-chips-rows` rows (3 by default), then scrolls, so every chip stays in view
 * and reachable with the arrow keys. Set the variable to change the cap:
 * `[--combobox-chips-rows:5]`. Pass `rejected` to shake the field when typed text is refused.
 * Its inset centres one row of chips, each as tall as an embedded
 * control, in the control height, less the border, so a single row matches a plain combobox
 * input.
 */
interface ComboboxChipsProps extends ComboboxPrimitive.Chips.Props {
  /**
   * What the field last refused, such as `useTagCreation`'s `rejected`. The field shakes each
   * time this becomes a new, non-empty list.
   */
  rejected?: readonly unknown[] | undefined;
}

const ComboboxChips = ({
  className,
  ref,
  rejected,
  ...props
}: ComboboxChipsProps) => {
  const field = React.useRef<HTMLDivElement | null>(null);

  useShake(
    rejected !== undefined && rejected.length > 0 && rejected,
    () => field.current
  );

  return (
    <ComboboxPrimitive.Chips
      data-slot="combobox-chips"
      ref={useMergedRefs(field, ref)}
      className={cn(
        "flex max-h-[calc(var(--combobox-chips-rows,3)*(var(--control-height-embedded)+var(--space-tight))-var(--space-tight)+2*var(--combobox-chips-inset))] min-h-control flex-wrap items-center gap-tight overflow-y-auto overscroll-contain rounded-lg border surface-field px-2.5 py-[calc(var(--combobox-chips-inset)-1px)] text-control transition-button duration-150 [--combobox-chips-inset:calc((var(--control-height)-var(--control-height-embedded))/2)] has-aria-invalid:surface-invalid has-data-[slot=combobox-chip]:px-1 motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  );
};

type ComboboxChipVariant = NonNullable<
  VariantProps<typeof badgeVariants>["variant"]
>;

interface ComboboxChipProps extends ComboboxPrimitive.Chip.Props {
  /** The Badge look. Tag colours, such as `tag-blue`, tell tag families apart. */
  variant?: ComboboxChipVariant | undefined;
  showRemove?: boolean | undefined;
}

/**
 * One picked value, drawn as a Badge. A long label fades out at the chip's width cap, 12rem or
 * the field's width, just before the remove button, as a sidebar row's label fades before its
 * actions, and shows whole in a tooltip while cut. Change the cap with a `max-w-*` class. It
 * drops the Badge's transparent border, so it is exactly as tall as its remove button and a row
 * of chips keeps the field at the control height.
 */
const ComboboxChip = ({
  className,
  children,
  variant = "tag-gray",
  showRemove = true,
  ...props
}: ComboboxChipProps) => (
  <ComboboxPrimitive.Chip
    data-slot="combobox-chip"
    render={<Badge variant={variant} />}
    className={cn(
      "max-w-[min(100%,--spacing(48))] min-w-0 shrink border-0 has-data-[slot=combobox-chip-remove]:pe-0 aria-disabled:opacity-50",
      className
    )}
    {...props}
  >
    <Truncate variant="fade" tooltip>
      {children}
    </Truncate>
    {showRemove && (
      <ComboboxPrimitive.ChipRemove
        render={<Button variant="ghost" size="icon-xs" />}
        className="-ms-0.5 rounded-full opacity-60 hover:opacity-100"
        data-slot="combobox-chip-remove"
      >
        <Icon name="x" className="pointer-events-none" />
      </ComboboxPrimitive.ChipRemove>
    )}
  </ComboboxPrimitive.Chip>
);

const ComboboxChipsInput = ({
  className,
  ...props
}: ComboboxPrimitive.Input.Props) => (
  <ComboboxPrimitive.Input
    data-slot="combobox-chip-input"
    // Sized to its placeholder or text, so it wraps to the next row instead of cutting the
    // placeholder off, then grows to fill the row. Without field-sizing it keeps the browser's
    // default width.
    className={cn(
      "field-sizing-content max-w-full min-w-16 grow basis-auto outline-none",
      className
    )}
    {...props}
  />
);

const useComboboxAnchor = () => React.useRef<HTMLDivElement | null>(null);

export {
  createComboboxItems,
  Combobox,
  ComboboxInput,
  ComboboxSearchInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  ComboboxGroup,
  ComboboxLabel,
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxStatus,
  ComboboxClear,
  ComboboxSeparator,
  ComboboxChips,
  ComboboxChip,
  ComboboxChipsInput,
  ComboboxTrigger,
  ComboboxValue,
  useComboboxAnchor,
};
