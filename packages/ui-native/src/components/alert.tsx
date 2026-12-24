import type { IconName } from "@erbium-ui/icons";

import { splitChildren } from "#lib/children";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Icon } from "./icon";
import { Text } from "./text";
import type { TextProps } from "./text";

const alertVariants = {
  default: {
    className: "surface-panel text-card-foreground",
    icon: "info",
    iconClassName: "",
  },
  error: {
    className: "surface-tint-error-soft text-error-soft-foreground",
    icon: "octagon-x",
    iconClassName: "text-error",
  },
  info: {
    className: "surface-tint-info-soft text-info-soft-foreground",
    icon: "info",
    iconClassName: "text-info",
  },
  success: {
    className: "surface-tint-success-soft text-success-soft-foreground",
    icon: "circle-check",
    iconClassName: "text-success",
  },
  warning: {
    className: "surface-tint-warning-soft text-warning-soft-foreground",
    icon: "triangle-alert",
    iconClassName: "text-warning",
  },
} as const satisfies Record<
  string,
  { className: string; icon: IconName; iconClassName: string }
>;

interface AlertProps extends BoxProps {
  variant?: keyof typeof alertVariants | undefined;
}

/** What needs attention on the screen. An `AlertAction` directly inside stands at the end. */
const Alert = ({
  children,
  className,
  variant = "default",
  ...props
}: AlertProps) => {
  const look = alertVariants[variant];
  const { parts, rest } = splitChildren(children, AlertAction);

  return (
    <Box
      accessibilityLiveRegion="polite"
      role="alert"
      {...props}
      className={cn(
        "w-full flex-row items-start gap-related rounded-lg px-2.5 py-2 text-caption",
        look.className,
        className
      )}
    >
      <Icon className={cn("mt-0.5", look.iconClassName)} name={look.icon} />
      <Box className="flex-1 gap-joined">{rest}</Box>
      {parts}
    </Box>
  );
};

const AlertTitle = ({ className, ...props }: TextProps) => (
  <Text {...props} className={cn("text-control", className)} />
);

const AlertDescription = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

const AlertAction = ({ className, ...props }: BoxProps) => (
  <Box {...props} className={cn("shrink-0 self-center", className)} />
);

export { Alert, AlertAction, AlertDescription, AlertTitle };

export type { AlertProps };
