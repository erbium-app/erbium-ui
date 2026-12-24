import type * as React from "react";

import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import { createPopup, useControlledOpen, usePositioner } from "#internal/popup";
import type {
  PopupChangeDetails,
  PopupPortalProps,
  PopupRootProps,
  PopupState,
  PopupTriggerState,
  PositionerProps,
} from "#internal/popup";

const popup = createPopup({ modal: true, name: "Popover" });

type PopoverRootProps = PopupRootProps;

type PopoverChangeDetails = PopupChangeDetails;

type PopoverTriggerProps = PressablePartProps<PopupTriggerState>;

type PopoverPortalProps = PopupPortalProps;

type PopoverBackdropProps = ViewPartProps<PopupState>;

type PopoverPositionerProps = PositionerProps;

type PopoverPopupProps = ViewPartProps<PopupState>;

type PopoverTitleProps = TextPartProps;

type PopoverDescriptionProps = TextPartProps;

type PopoverCloseProps = PressablePartProps<{ disabled: boolean }>;

/** Holds whether the popover is open. Renders no element. */
const Root = ({ children, ...options }: PopoverRootProps) => (
  <popup.Context.Provider value={useControlledOpen(options)}>
    {children}
  </popup.Context.Provider>
);

const Popup = (props: PopoverPopupProps): React.ReactElement => (
  <popup.Popup own={{ role: "dialog" }} {...props} />
);

/** Content that opens beside its trigger. */
const Popover = {
  Backdrop: popup.Backdrop,
  Close: popup.Close,
  Description: popup.Description,
  Portal: popup.Portal,
  Positioner: popup.Positioner,
  Title: popup.Title,
  Trigger: popup.Trigger,
  Popup,
  Root,
};

export { Popover, usePositioner as usePopoverPositioner };

export type {
  PopoverBackdropProps,
  PopoverChangeDetails,
  PopoverCloseProps,
  PopoverDescriptionProps,
  PopoverPopupProps,
  PopoverPortalProps,
  PopoverPositionerProps,
  PopoverRootProps,
  PopoverTitleProps,
  PopoverTriggerProps,
};
