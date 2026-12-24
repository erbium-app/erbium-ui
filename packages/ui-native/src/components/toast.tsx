import {
  createToastManager,
  Toast as ToastPrimitive,
  useToastManager,
} from "@erbium-ui/react-native/toast";
import type {
  ToastDescriptionProps as ToastDescriptionPrimitiveProps,
  ToastProviderProps,
  ToastRootProps,
  ToastTitleProps as ToastTitlePrimitiveProps,
  ToastViewportProps as ToastViewportPrimitiveProps,
} from "@erbium-ui/react-native/toast";
import * as React from "react";
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Icon } from "./icon";
import { Spinner } from "./spinner";

const types = {
  default: { className: "surface-overlay text-popover-foreground", icon: null },
  error: {
    className: "surface-tint-error-soft text-error-soft-foreground",
    icon: <Icon className="text-error" name="octagon-x" />,
  },
  info: {
    className: "surface-tint-info-soft text-info-soft-foreground",
    icon: <Icon className="text-info" name="info" />,
  },
  loading: {
    className: "surface-overlay text-popover-foreground",
    icon: <Spinner accessible={false} />,
  },
  success: {
    className: "surface-tint-success-soft text-success-soft-foreground",
    icon: <Icon className="text-success" name="circle-check" />,
  },
  warning: {
    className: "surface-tint-warning-soft text-warning-soft-foreground",
    icon: <Icon className="text-warning" name="triangle-alert" />,
  },
};

type ToastType = keyof typeof types;

const isToastType = (type: string): type is ToastType =>
  Object.hasOwn(types, type);

const typeOf = (type: string | undefined): ToastType =>
  type !== undefined && isToastType(type) ? type : "default";

/** Shows, updates and closes toasts from anywhere: `toast.add({ title: "Saved" })`. */
const toast = createToastManager();

const ToastProvider = (props: ToastProviderProps) => (
  <ToastPrimitive.Provider {...props} />
);

const ToastPortal = ToastPrimitive.Portal;

type ToastPosition = "bottom" | "top";

const PositionContext = React.createContext<ToastPosition>("top");

interface ToastViewportProps extends Styled<ToastViewportPrimitiveProps> {
  /** Which end of the screen the toasts stand at. @default "top" */
  position?: ToastPosition | undefined;
}

const ToastViewport = ({
  className,
  position = "top",
  ...props
}: ToastViewportProps) => (
  <PositionContext.Provider value={position}>
    <ToastPrimitive.Viewport
      {...props}
      className={cn(
        "gap-related p-4",
        // The newest is always nearest to the edge it came from.
        position === "top"
          ? "flex-col-reverse justify-end"
          : "flex-col justify-end",
        className
      )}
    />
  </PositionContext.Provider>
);

type ToastProps = Styled<ToastRootProps>;

const Toast = ({ children, className, toast: item, ...props }: ToastProps) => {
  const position = React.useContext(PositionContext);

  return (
    <ToastPrimitive.Root
      render={
        <Animated.View
          entering={(position === "top" ? FadeInUp : FadeInDown).duration(250)}
          exiting={FadeOut.duration(150)}
          layout={LinearTransition.duration(motion.slide.duration)}
        />
      }
      swipeDirection={
        position === "top" ? ["up", "left", "right"] : ["down", "left", "right"]
      }
      toast={item}
      {...props}
      {...scoped(
        cn(
          "w-full max-w-sm flex-row items-center gap-related self-center rounded-2xl py-3 ps-4 pe-3",
          types[typeOf(item.type)].className,
          className
        ),
        children
      )}
    />
  );
};

const ToastContent = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn("flex-1 flex-row items-center gap-related", className)}
  />
);

const foregrounds = {
  default: { className: "text-popover-foreground" },
  error: { className: "text-error-soft-foreground" },
  info: { className: "text-info-soft-foreground" },
  loading: { className: "text-popover-foreground" },
  success: { className: "text-success-soft-foreground" },
  warning: { className: "text-warning-soft-foreground" },
};

const foregroundOf = (type: string | undefined) =>
  foregrounds[typeOf(type)].className;

const ToastTitle = ({
  className,
  ...props
}: Styled<ToastTitlePrimitiveProps>) => (
  <ToastPrimitive.Title
    {...props}
    className={({ type }) =>
      cn("text-control", foregroundOf(type ?? undefined), className)
    }
  />
);

const ToastDescription = ({
  className,
  ...props
}: Styled<ToastDescriptionPrimitiveProps>) => (
  <ToastPrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

/** The toast's button, from the toast's `actionProps`. */
const ToastAction = ({
  size = "sm",
  variant = "outline",
  ...props
}: ButtonProps) => (
  <ToastPrimitive.Action
    render={<Button size={size} variant={variant} {...props} />}
  />
);

const ToastClose = ({ children, ...props }: ButtonProps) => (
  <ToastPrimitive.Close
    hitSlop={hitSlopFor(24, true)}
    render={
      <Button
        aria-label="Close toast"
        size="icon-xs"
        variant="ghost"
        {...props}
      >
        {children ?? <Icon name="x" />}
      </Button>
    }
  />
);

const ToastIcon = ({ type }: { type: string | undefined }) => {
  const { icon } = types[typeOf(type)];

  return icon;
};

const ToastList = () => {
  const { toasts } = useToastManager();

  return toasts.map((item) => (
    <Toast key={item.id} toast={item}>
      <ToastContent>
        <ToastIcon type={item.type} />
        <Box className="flex-1 gap-joined">
          <ToastTitle />
          <ToastDescription />
        </Box>
        <ToastAction />
      </ToastContent>
      <ToastClose />
    </Toast>
  ));
};

interface ToasterProps extends Pick<ToastProviderProps, "limit" | "timeout"> {
  /** @default "top" */
  position?: ToastPosition | undefined;
}

/** Shows what `toast` adds. Mount it once, inside the `PortalProvider`. */
const Toaster = ({ position, ...props }: ToasterProps) => (
  <ToastProvider toastManager={toast} {...props}>
    <ToastPortal>
      <ToastViewport position={position}>
        <ToastList />
      </ToastViewport>
    </ToastPortal>
  </ToastProvider>
);

export {
  Toast,
  toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  Toaster,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  useToastManager,
};

export type {
  ToasterProps,
  ToastPosition,
  ToastProps,
  ToastType,
  ToastViewportProps,
};
