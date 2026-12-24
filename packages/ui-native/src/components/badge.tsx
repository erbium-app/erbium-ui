import type { IconName } from "@erbium-ui/icons";

import { toneClassNames } from "#lib/tones";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Icon } from "./icon";
import { Spinner } from "./spinner";

const statusIcons = {
  error: "octagon-x",
  "ghost-error": "octagon-x",
  "ghost-info": "info",
  "ghost-success": "circle-check",
  "ghost-warning": "triangle-alert",
  info: "info",
  success: "circle-check",
  warning: "triangle-alert",
} as const satisfies Record<string, IconName>;

type StatusVariant = keyof typeof statusIcons;

const isStatus = (variant: string): variant is StatusVariant =>
  Object.hasOwn(statusIcons, variant);

type BadgeProps = BoxProps & { loading?: boolean | undefined } & (
    | { statusIcon: true; variant: StatusVariant }
    | {
        statusIcon?: false | undefined;
        variant?: keyof typeof toneClassNames | undefined;
      }
  );

/** A short state or count. */
const Badge = ({
  children,
  className,
  loading = false,
  statusIcon = false,
  variant = "default",
  ...props
}: BadgeProps) => (
  <Box
    aria-busy={loading}
    iconClassName="size-3"
    {...props}
    className={cn(
      "min-h-badge shrink-0 flex-row items-center justify-center gap-tight self-start overflow-hidden rounded-4xl px-2 text-control-sm",
      toneClassNames[variant],
      className
    )}
  >
    {loading ? <Spinner accessible={false} className="size-3" /> : null}
    {!loading && statusIcon && isStatus(variant) ? (
      <Icon name={statusIcons[variant]} />
    ) : null}
    {children}
  </Box>
);

export { Badge };

export type { BadgeProps };
