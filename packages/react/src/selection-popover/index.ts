import { Popover } from "@base-ui/react/popover";

import {
  SelectionPopoverPopup,
  SelectionPopoverPortal,
  SelectionPopoverPositioner,
  SelectionPopoverRoot,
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
  Popup: SelectionPopoverPopup,
  Portal: SelectionPopoverPortal,
  Positioner: SelectionPopoverPositioner,
  Root: SelectionPopoverRoot,
  View: SelectionPopoverView,
};

export { SelectionPopover };

export { useSelectionPopover, useSelectionPopoverPopupElement } from "./parts";

export { useDomSelectionSource } from "./dom-source";

export { createSelectionStore, inactiveSnapshot } from "./source";

export type {
  SelectionPopoverPopupProps,
  SelectionPopoverPortalProps,
  SelectionPopoverPositionerProps,
  SelectionPopoverRootProps,
  SelectionPopoverViewChangeDetails,
  SelectionPopoverViewChangeReason,
  SelectionPopoverViewProps,
  UseSelectionPopoverReturn,
} from "./parts";

export type { DomSelectionSourceOptions } from "./dom-source";

export type {
  SelectionAnchors,
  SelectionSnapshot,
  SelectionSource,
} from "./source";

export * from "./core";
