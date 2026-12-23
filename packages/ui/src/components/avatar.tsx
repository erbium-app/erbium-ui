import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import * as React from "react";

import { skeletonBlock } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

const Avatar = ({
  className,
  size = "default",
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "lg";
}) => (
  <AvatarPrimitive.Root
    data-slot="avatar"
    {...skeletonBlock}
    data-size={size}
    className={cn(
      "group/avatar relative isolate inline-flex size-(--avatar-size,2rem) shrink-0 items-center justify-center rounded-avatar align-middle select-none data-[size=lg]:[--avatar-size:2.5rem] data-[size=sm]:[--avatar-size:1.5rem]",
      className
    )}
    {...props}
  />
);

/* The image and fallback each carry the surface so badge and group mask cutouts expose the
   surface behind the avatar, not an extra background on the root. */
const AvatarImage = ({ className, ...props }: AvatarPrimitive.Image.Props) => (
  <AvatarPrimitive.Image
    data-slot="avatar-image"
    className={cn(
      "absolute inset-0 z-10 size-full rounded-[inherit] surface-control object-cover data-error:invisible data-loading:invisible",
      className
    )}
    {...props}
  />
);

const AvatarFallback = ({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) => (
  <AvatarPrimitive.Fallback
    data-slot="avatar-fallback"
    className={cn(
      "absolute inset-0 flex size-full items-center justify-center rounded-[inherit] surface-control font-medium text-muted-foreground select-none [&>svg]:size-[calc(var(--avatar-size,2rem)*0.5)]",
      className
    )}
    {...props}
  />
);

const AvatarBadge = ({ className, ...props }: React.ComponentProps<"span">) => (
  <span
    data-slot="avatar-badge"
    className={cn(
      "absolute inset-e-0 bottom-0 z-30 inline-flex size-[max(0.5rem,calc(var(--avatar-size,2rem)*0.3125))] items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color select-none [&>svg]:size-[calc(var(--avatar-size,2rem)*0.25)]",
      className
    )}
    {...props}
  />
);

const AvatarGroup = ({
  className,
  topmost = "last",
  ...props
}: React.ComponentProps<"div"> & { topmost?: "first" | "last" }) => (
  <div
    data-slot="avatar-group"
    data-topmost={topmost}
    className={cn("group/avatar-group flex w-fit items-center", className)}
    {...props}
  />
);

const AvatarGroupCount = ({
  className,
  children,
  ...props
}: React.ComponentProps<typeof Avatar>) => (
  <Avatar
    data-slot="avatar-group-count"
    className={cn("text-muted-foreground tabular-nums", className)}
    {...props}
  >
    <AvatarFallback>{children}</AvatarFallback>
  </Avatar>
);

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
};
