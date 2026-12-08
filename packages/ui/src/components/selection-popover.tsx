import {
  SelectionPopover as SelectionPopoverPrimitive,
  useSelectionPopover,
} from "@erbium-ui/react/selection-popover";
import type {
  SelectionPopoverPopupProps,
  SelectionPopoverPositionerProps,
  SelectionPopoverRootProps,
  SelectionPopoverViewProps,
} from "@erbium-ui/react/selection-popover";
import type { ComponentProps } from "react";

import {
  popoverMotionClassName,
  popoverPopupClassName,
} from "../classes/popover";
import { cn } from "../lib/utils";
import { Toolbar } from "./toolbar";

// Unlike popovers that move between triggers, a view does not transition its position: Base UI
// places it at the page's origin before measuring, and only trigger opens disable the transition.
const positionerClassName = "isolate z-50";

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
  Pick<SelectionPopoverViewProps, "value">;

/**
 * A panel below the selection's block, as wide as the block. It takes focus and holds the
 * selection; Escape returns to the toolbar.
 */
const SelectionPopoverPanel = ({
  value,
  align = "start",
  alignOffset,
  anchor,
  side = "bottom",
  sideOffset = 8,
  className,
  ...props
}: SelectionPopoverPanelProps) => {
  const { anchors } = useSelectionPopover();

  return (
    <SelectionPopoverPrimitive.View value={value}>
      <SelectionPopoverPrimitive.Portal>
        <SelectionPopoverPrimitive.Positioner
          align={align}
          alignOffset={alignOffset}
          anchor={anchor ?? anchors?.block}
          className={positionerClassName}
          side={side}
          sideOffset={sideOffset}
        >
          <SelectionPopoverPrimitive.Popup
            data-slot="selection-popover-panel"
            data-not-typeset=""
            className={cn(
              popoverPopupClassName,
              "w-(--anchor-width) max-w-(--available-width)",
              className
            )}
            {...props}
          />
        </SelectionPopoverPrimitive.Positioner>
      </SelectionPopoverPrimitive.Portal>
    </SelectionPopoverPrimitive.View>
  );
};

export { SelectionPopover, SelectionPopoverPanel, SelectionPopoverToolbar };
