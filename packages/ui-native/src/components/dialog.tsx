import { Dialog as DialogPrimitive } from "@erbium-ui/react-native/dialog";
import type {
  DialogBackdropProps,
  DialogDescriptionProps as DialogDescriptionPrimitiveProps,
  DialogPopupProps,
  DialogPortalProps,
  DialogTitleProps as DialogTitlePrimitiveProps,
  DialogViewportProps,
} from "@erbium-ui/react-native/dialog";
import { ScrollView } from "react-native";
import Animated from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import { Icon } from "./icon";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = ({
  className,
  ...props
}: Styled<DialogBackdropProps>) => (
  <DialogPrimitive.Backdrop
    render={
      <Animated.View
        entering={motion.backdropIn}
        exiting={motion.backdropOut}
      />
    }
    {...props}
    className={cn("bg-overlay-backdrop", className)}
  />
);

const DialogViewport = ({
  className,
  ...props
}: Styled<DialogViewportProps>) => (
  <DialogPrimitive.Viewport
    {...props}
    className={cn("items-center justify-center p-4", className)}
  />
);

/** The window alone, without a surface, for a layout of your own such as a full-screen list. */
const DialogPopup = ({
  children,
  className = "",
  ...props
}: Styled<DialogPopupProps>) => (
  <DialogPrimitive.Popup
    render={
      <Animated.View entering={motion.popupIn} exiting={motion.popupOut} />
    }
    {...props}
    {...scoped(className, children)}
  />
);

interface DialogPanelProps
  extends
    Styled<DialogPopupProps>,
    Pick<DialogPortalProps, "contexts" | "disablePointerDismissal"> {
  /** What screen readers call the close button. @default "Close" */
  closeLabel?: string | undefined;
  /** @default true */
  showCloseButton?: boolean | undefined;
}

/** The dialog's window, with its backdrop. */
const DialogPanel = ({
  children,
  className,
  closeLabel = "Close",
  contexts,
  disablePointerDismissal,
  showCloseButton = true,
  ...props
}: DialogPanelProps) => (
  <DialogPortal
    contexts={contexts}
    disablePointerDismissal={disablePointerDismissal}
  >
    <DialogOverlay />
    <DialogViewport>
      <DialogPopup
        {...props}
        className={cn(
          "w-full max-w-sm overflow-hidden rounded-xl surface-modal text-caption text-popover-foreground",
          className
        )}
      >
        {children}
        {showCloseButton ? (
          <DialogClose
            render={
              <Button
                aria-label={closeLabel}
                className="absolute inset-e-2 top-2"
                size="icon-sm"
                variant="ghost"
              >
                <Icon name="x" />
              </Button>
            }
          />
        ) : null}
      </DialogPopup>
    </DialogViewport>
  </DialogPortal>
);

const DialogHeader = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn("shrink-0 gap-tight px-panel pe-12 pt-4", className)}
  />
);

/** The part that scrolls when the dialog is taller than the screen. */
const DialogContent = ({
  children,
  className,
}: Pick<BoxProps, "children" | "className">) => {
  const content = scoped(cn("p-panel", className), children);

  return (
    <ScrollView
      bounces={false}
      className="shrink grow-0"
      contentContainerClassName={content.className}
      keyboardShouldPersistTaps="handled"
    >
      {content.children}
    </ScrollView>
  );
};

interface DialogFooterProps extends BoxProps {
  /** @default "Close" */
  closeLabel?: string | undefined;
  /** @default false */
  showCloseButton?: boolean | undefined;
}

const DialogFooter = ({
  children,
  className,
  closeLabel = "Close",
  showCloseButton = false,
  ...props
}: DialogFooterProps) => (
  <Box
    {...props}
    className={cn(
      "shrink-0 flex-row flex-wrap justify-end gap-related surface-footer px-panel py-3",
      className
    )}
  >
    {children}
    {showCloseButton ? (
      <DialogClose render={<Button variant="outline">{closeLabel}</Button>} />
    ) : null}
  </Box>
);

type DialogTitleProps = Styled<DialogTitlePrimitiveProps>;

const DialogTitle = ({ className, ...props }: DialogTitleProps) => (
  <DialogPrimitive.Title
    {...props}
    className={cn("text-subtitle text-popover-foreground", className)}
  />
);

type DialogDescriptionProps = Styled<DialogDescriptionPrimitiveProps>;

const DialogDescription = ({ className, ...props }: DialogDescriptionProps) => (
  <DialogPrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPanel,
  DialogPopup,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  DialogViewport,
};

export type { DialogFooterProps, DialogPanelProps };
