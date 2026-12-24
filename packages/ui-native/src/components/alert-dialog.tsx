import { AlertDialog as AlertDialogPrimitive } from "@erbium-ui/react-native/alert-dialog";
import type {
  AlertDialogBackdropProps,
  AlertDialogDescriptionProps as AlertDialogDescriptionPrimitiveProps,
  AlertDialogPopupProps,
  AlertDialogPortalProps,
  AlertDialogTitleProps as AlertDialogTitlePrimitiveProps,
  AlertDialogViewportProps,
} from "@erbium-ui/react-native/alert-dialog";
import * as React from "react";
import Animated from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";

const AlertDialog = AlertDialogPrimitive.Root;
const AlertDialogTrigger = AlertDialogPrimitive.Trigger;
const AlertDialogPortal = AlertDialogPrimitive.Portal;

const AlertDialogOverlay = ({
  className,
  ...props
}: Styled<AlertDialogBackdropProps>) => (
  <AlertDialogPrimitive.Backdrop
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

const AlertDialogViewport = ({
  className,
  ...props
}: Styled<AlertDialogViewportProps>) => (
  <AlertDialogPrimitive.Viewport
    {...props}
    className={cn("items-center justify-center p-4", className)}
  />
);

type AlertDialogSize = "default" | "sm";

const SizeContext = React.createContext<AlertDialogSize>("default");

interface AlertDialogContentProps
  extends
    Styled<AlertDialogPopupProps>,
    Pick<AlertDialogPortalProps, "contexts"> {
  /** `sm` puts the two answers side by side. */
  size?: AlertDialogSize | undefined;
}

/** A question the app cannot go on without. Only an answer closes it. */
const AlertDialogContent = ({
  children,
  className,
  contexts,
  size = "default",
  ...props
}: AlertDialogContentProps) => (
  <AlertDialogPortal contexts={contexts}>
    <AlertDialogOverlay />
    <AlertDialogViewport>
      <SizeContext.Provider value={size}>
        <AlertDialogPrimitive.Popup
          render={
            <Animated.View
              entering={motion.popupIn}
              exiting={motion.popupOut}
            />
          }
          {...props}
          {...scoped(
            cn(
              "w-full max-w-xs gap-group overflow-hidden rounded-xl surface-modal pt-4 text-caption text-popover-foreground",
              className
            ),
            children
          )}
        />
      </SizeContext.Provider>
    </AlertDialogViewport>
  </AlertDialogPortal>
);

const AlertDialogHeader = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("shrink gap-related px-panel", className)} />
);

const AlertDialogFooter = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "shrink-0 gap-related surface-footer p-panel",
      React.useContext(SizeContext) === "sm"
        ? "flex-row justify-end"
        : "flex-col-reverse",
      className
    )}
  />
);

const AlertDialogMedia = ({ className, ...props }: BoxProps) => (
  <Box
    iconClassName="size-5"
    {...props}
    className={cn(
      "shrink-0 flex-row items-center gap-related px-panel text-muted-foreground",
      className
    )}
  />
);

const AlertDialogTitle = ({
  className,
  ...props
}: Styled<AlertDialogTitlePrimitiveProps>) => (
  <AlertDialogPrimitive.Title
    {...props}
    className={cn("text-subtitle text-popover-foreground", className)}
  />
);

const AlertDialogDescription = ({
  className,
  ...props
}: Styled<AlertDialogDescriptionPrimitiveProps>) => (
  <AlertDialogPrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

/** Closes the dialog without doing anything. */
const AlertDialogCancel = ({ variant = "outline", ...props }: ButtonProps) => (
  <AlertDialogPrimitive.Close
    render={<Button variant={variant} {...props} />}
  />
);

export {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogViewport,
};

export type { AlertDialogContentProps };
