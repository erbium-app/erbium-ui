import { Popover } from "@base-ui/react/popover";

import {
  SelectionPopoverMenuInput,
  SelectionPopoverMenuView,
  SelectionPopoverMenuPositioner,
  SelectionPopoverPopup,
  SelectionPopoverPortal,
  SelectionPopoverPositioner,
  SelectionPopoverRoot,
  SelectionPopoverTrigger,
  SelectionPopoverView,
} from "./parts";

/**
 * A popover beside a selection, with one view open at a time: `Root` follows a selection source,
 * each `View` is a Base UI popover, and `Portal`, `Positioner`, and `Popup` place it at the
 * selection or another anchor. `Arrow` and `Close` are Base UI's popover parts.
 */
const SelectionPopover = {
  Arrow: Popover.Arrow,
  Close: Popover.Close,
  MenuInput: SelectionPopoverMenuInput,
  MenuView: SelectionPopoverMenuView,
  MenuPositioner: SelectionPopoverMenuPositioner,
  Popup: SelectionPopoverPopup,
  Portal: SelectionPopoverPortal,
  Positioner: SelectionPopoverPositioner,
  Root: SelectionPopoverRoot,
  Trigger: SelectionPopoverTrigger,
  View: SelectionPopoverView,
};

export { SelectionPopover };

export { useSelectionPopover, useSelectionPopoverPopupElement } from "./parts";

export { useDomSelectionSource } from "./dom-source";

export { createSelectionStore, inactiveSnapshot } from "./source";
