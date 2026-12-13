import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import { SelectionPopover as SelectionPopoverPrimitive } from "@erbium-ui/react/selection-popover";
import type {
  SelectionPopoverPopupProps,
  SelectionPopoverPositionerProps,
  SelectionPopoverRootProps,
  SelectionPopoverViewProps,
} from "@erbium-ui/react/selection-popover";
import type { ComponentProps } from "react";

import { menuPopupClassName, menuItemClassName } from "#classes/menu";
import {
  popoverMotionClassName,
  popoverPopupClassName,
} from "#classes/popover";
import { cn } from "#lib/utils";

import { Toolbar, ToolbarButton } from "./toolbar";

// Unlike popovers that move between triggers, a view does not transition its position: Base UI
// places it at the page's origin before measuring, and only trigger opens disable the transition.
const positionerClassName = "isolate z-50";

const stackClassName = cn(
  popoverMotionClassName,
  "flex flex-col gap-tight text-caption text-popover-foreground"
);

type PlacementProps = Pick<
  SelectionPopoverPositionerProps,
  "align" | "alignOffset" | "anchor" | "side" | "sideOffset"
>;

/** Follows a selection and shows one of its views beside it. Pass a source, such as `useDomSelectionSource`. */
const SelectionPopover = (props: SelectionPopoverRootProps) => (
  <SelectionPopoverPrimitive.Root {...props} />
);

type SelectionPopoverToolbarProps = ComponentProps<typeof Toolbar> &
  PlacementProps &
  Partial<Pick<SelectionPopoverViewProps, "value">>;

/** A toolbar above the selection. It keeps the selection and the content's focus while pressed. */
const SelectionPopoverToolbar = ({
  value = "toolbar",
  align = "center",
  alignOffset,
  anchor,
  side = "top",
  sideOffset = 8,
  className,
  ...props
}: SelectionPopoverToolbarProps) => (
  <SelectionPopoverPrimitive.View value={value}>
    <SelectionPopoverPrimitive.Portal>
      <SelectionPopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className={positionerClassName}
        side={side}
        sideOffset={sideOffset}
      >
        <SelectionPopoverPrimitive.Popup
          data-slot="selection-popover-toolbar"
          data-not-typeset=""
          className={popoverMotionClassName}
        >
          <Toolbar className={cn("surface-overlay", className)} {...props} />
        </SelectionPopoverPrimitive.Popup>
      </SelectionPopoverPrimitive.Positioner>
    </SelectionPopoverPrimitive.Portal>
  </SelectionPopoverPrimitive.View>
);

type SelectionPopoverPanelProps = SelectionPopoverPopupProps &
  PlacementProps &
  Pick<SelectionPopoverViewProps, "value"> & { layout?: "panel" | "stack" };

/**
 * A panel below the selection's block, as wide as the block. It takes focus and holds the
 * selection; Escape returns to the toolbar.
 */
const SelectionPopoverPanel = ({
  value,
  layout = "panel",
  align = "start",
  alignOffset,
  anchor = "block",
  side = "bottom",
  sideOffset = 8,
  className,
  ...props
}: SelectionPopoverPanelProps) => (
  <SelectionPopoverPrimitive.View value={value}>
    <SelectionPopoverPrimitive.Portal>
      <SelectionPopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className={positionerClassName}
        side={side}
        sideOffset={sideOffset}
      >
        <SelectionPopoverPrimitive.Popup
          data-slot="selection-popover-panel"
          data-not-typeset=""
          className={cn(
            layout === "stack" ? stackClassName : popoverPopupClassName,
            "w-(--anchor-width) max-w-(--available-width)",
            className
          )}
          {...props}
        />
      </SelectionPopoverPrimitive.Positioner>
    </SelectionPopoverPrimitive.Portal>
  </SelectionPopoverPrimitive.View>
);

/** A searchable menu anchored to the selection's block. */
const SelectionPopoverMenu = ({
  value,
  className,
  align = "start",
  alignOffset,
  anchor,
  side = "bottom",
  sideOffset = 8,
  ...props
}: MenuPrimitive.Popup.Props & PlacementProps & { value: string }) => (
  <SelectionPopoverPrimitive.MenuView value={value}>
    <MenuPrimitive.Portal>
      <SelectionPopoverPrimitive.MenuPositioner
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        side={side}
        sideOffset={sideOffset}
        className={positionerClassName}
      >
        <MenuPrimitive.Popup
          data-slot="selection-popover-menu"
          data-not-typeset=""
          finalFocus={false}
          className={cn(
            stackClassName,
            "w-(--anchor-width) max-w-(--available-width)",
            className
          )}
          {...props}
        />
      </SelectionPopoverPrimitive.MenuPositioner>
    </MenuPrimitive.Portal>
  </SelectionPopoverPrimitive.MenuView>
);

const SelectionPopoverMenuList = ({
  className,
  ...props
}: MenuPrimitive.List.Props) => (
  <MenuPrimitive.List
    data-slot="selection-popover-menu-list"
    className={cn(
      menuPopupClassName,
      "w-56 max-w-full empty:hidden",
      className
    )}
    {...props}
  />
);

/** A toolbar button that opens a named selection view. */
const SelectionPopoverTrigger = ({
  view,
  ...props
}: ComponentProps<typeof ToolbarButton> & { view: string }) => (
  <SelectionPopoverPrimitive.Trigger
    view={view}
    render={<ToolbarButton {...props} />}
  />
);

/** Keep the prompt focused until Tab enters the vertical action list. */
const SelectionPopoverActions = ({
  className,
  ...props
}: ToolbarPrimitive.Root.Props) => (
  <ToolbarPrimitive.Root
    {...props}
    orientation="vertical"
    data-slot="selection-popover-actions"
    className={cn(menuPopupClassName, "w-56 max-w-full", className)}
  />
);

const SelectionPopoverAction = ({
  className,
  ...props
}: ToolbarPrimitive.Button.Props) => (
  <ToolbarPrimitive.Button
    data-slot="selection-popover-action"
    className={cn(menuItemClassName, className)}
    {...props}
  />
);

export {
  SelectionPopover,
  SelectionPopoverMenu,
  SelectionPopoverMenuList,
  SelectionPopoverPanel,
  SelectionPopoverToolbar,
  SelectionPopoverTrigger,
  SelectionPopoverAction,
  SelectionPopoverActions,
};
