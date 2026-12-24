import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Text } from "./text";
import type { TextProps } from "./text";

/** Stands where content would be, and says how to get some. */
const Empty = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "w-full grow items-center justify-center gap-group rounded-xl border border-dashed border-border p-8 text-center",
      className
    )}
  />
);

const EmptyHeader = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn("w-full max-w-sm items-center gap-related", className)}
  />
);

const mediaVariants = {
  default: { className: "" },
  icon: { className: "size-10 rounded-lg surface-control text-foreground" },
};

interface EmptyMediaProps extends BoxProps {
  variant?: keyof typeof mediaVariants | undefined;
}

const EmptyMedia = ({
  className,
  variant = "default",
  ...props
}: EmptyMediaProps) => (
  <Box
    iconClassName="size-5"
    {...props}
    className={cn(
      "mb-2 shrink-0 items-center justify-center",
      mediaVariants[variant].className,
      className
    )}
  />
);

const EmptyTitle = ({ className, ...props }: TextProps) => (
  <Text role="heading" {...props} className={cn("text-subtitle", className)} />
);

const EmptyDescription = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

const EmptyContent = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "w-full max-w-sm items-center gap-related text-caption",
      className
    )}
  />
);

export {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
};

export type { EmptyMediaProps };
