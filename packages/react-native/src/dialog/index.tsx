import { StyleSheet, View } from "react-native";

import { Part } from "#internal/part";
import type {
  PressablePartProps,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import {
  createPopup,
  useControlledOpen,
  useKeyboardOverlap,
} from "#internal/popup";
import type {
  PopupChangeDetails,
  PopupPortalProps,
  PopupRootProps,
  PopupState,
  PopupTriggerState,
} from "#internal/popup";
import { usePortalInsets } from "#portal/index";

type DialogRootProps = PopupRootProps;

type DialogChangeDetails = PopupChangeDetails;

type DialogTriggerProps = PressablePartProps<PopupTriggerState>;

type DialogPortalProps = PopupPortalProps;

type DialogBackdropProps = ViewPartProps<PopupState>;

type DialogViewportProps = ViewPartProps<PopupState>;

type DialogPopupProps = ViewPartProps<PopupState>;

type DialogTitleProps = TextPartProps;

type DialogDescriptionProps = TextPartProps;

type DialogCloseProps = PressablePartProps<{ disabled: boolean }>;

/** Builds the dialog parts for one kind of dialog. */
const createDialog = (name: string, role: "dialog" | "alertdialog") => {
  const popup = createPopup({ modal: true, name });

  /** Holds whether the dialog is open. Renders no element. */
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- it uses the popup of the dialog being built.
  const Root = ({ children, ...options }: DialogRootProps) => (
    <popup.Context.Provider value={useControlledOpen(options)}>
      {children}
    </popup.Context.Provider>
  );

  const DialogPortal = ({
    disablePointerDismissal = role === "alertdialog",
    ...props
  }: DialogPortalProps) => (
    <popup.Portal
      disablePointerDismissal={disablePointerDismissal}
      {...props}
    />
  );

  /**
   * The area the dialog is laid out in: the screen, less its insets and the keyboard. Presses
   * that miss the dialog go through it.
   */
  const Viewport = (props: DialogViewportProps) => {
    const { open } = popup.usePopup(`${name}.Viewport`);
    const insets = usePortalInsets();
    const { onLayout, overlap, ref } = useKeyboardOverlap();

    return (
      <View
        collapsable={false}
        onLayout={onLayout}
        pointerEvents="box-none"
        ref={ref}
        style={[
          StyleSheet.absoluteFill,
          {
            paddingBottom: Math.max(insets.bottom, overlap),
            paddingLeft: insets.left,
            paddingRight: insets.right,
            paddingTop: insets.top,
          },
        ]}
      >
        <Part
          as="view"
          own={{ pointerEvents: "box-none", style: { flex: 1 } }}
          props={props}
          state={{ open }}
        />
      </View>
    );
  };

  const Popup = (props: DialogPopupProps) => (
    <popup.Popup own={{ role }} {...props} />
  );

  return {
    Backdrop: popup.Backdrop,
    Close: popup.Close,
    Description: popup.Description,
    Portal: DialogPortal,
    Title: popup.Title,
    Trigger: popup.Trigger,
    Popup,
    Root,
    Viewport,
  };
};

/** A modal window over the app. A press outside, the back button and the escape gesture close it. */
const Dialog = createDialog("Dialog", "dialog");

export { createDialog, Dialog };

export type {
  DialogBackdropProps,
  DialogChangeDetails,
  DialogCloseProps,
  DialogDescriptionProps,
  DialogPopupProps,
  DialogPortalProps,
  DialogRootProps,
  DialogTitleProps,
  DialogTriggerProps,
  DialogViewportProps,
};
