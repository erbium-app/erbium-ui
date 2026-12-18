import { Toolbar as ToolbarPrimitive } from "@base-ui/react/toolbar";
import type { VariantProps } from "class-variance-authority";
import { createContext, useContext } from "react";

import { buttonVariants } from "#classes/button";
import { linkAttributes } from "#lib/external-link";
import { cn } from "#lib/utils";

import { Separator } from "./separator";
import { TooltipProvider, tooltipGroupDelay } from "./tooltip";

type ToolbarActionProps = VariantProps<typeof buttonVariants>;

type ToolbarSizeProps = Pick<ToolbarActionProps, "size">;

const ToolbarSizeContext = createContext<ToolbarActionProps["size"]>("default");

const Toolbar = ({
  className,
  size = "default",
  ...props
}: ToolbarPrimitive.Root.Props & ToolbarSizeProps) => (
  <ToolbarSizeContext.Provider value={size}>
    <TooltipProvider delay={tooltipGroupDelay}>
      <ToolbarPrimitive.Root
        data-slot="toolbar"
        data-size={size}
        className={cn(
          "flex w-fit items-center gap-tight rounded-xl surface-panel p-1 text-foreground data-vertical:flex-col data-vertical:items-stretch",
          className
        )}
        {...props}
      />
    </TooltipProvider>
  </ToolbarSizeContext.Provider>
);

const ToolbarGroup = ({
  className,
  size,
  ...props
}: ToolbarPrimitive.Group.Props & ToolbarSizeProps) => {
  const inheritedSize = useContext(ToolbarSizeContext);
  const resolvedSize = size ?? inheritedSize;

  return (
    <ToolbarSizeContext.Provider value={resolvedSize}>
      <ToolbarPrimitive.Group
        data-slot="toolbar-group"
        data-size={resolvedSize}
        className={cn(
          "flex items-center gap-joined data-vertical:flex-col data-vertical:items-stretch",
          className
        )}
        {...props}
      />
    </ToolbarSizeContext.Provider>
  );
};

const ToolbarButton = ({
  className,
  variant = "ghost",
  size: itemSize,
  ...props
}: ToolbarPrimitive.Button.Props & ToolbarActionProps) => {
  const inheritedSize = useContext(ToolbarSizeContext);
  const size = itemSize === undefined ? inheritedSize : itemSize;

  return (
    <ToolbarPrimitive.Button
      data-slot="toolbar-button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ size, variant }), className)}
      {...props}
    />
  );
};

const ToolbarLink = ({
  className,
  variant = "ghost",
  size: itemSize,
  ...props
}: ToolbarPrimitive.Link.Props & ToolbarActionProps) => {
  const inheritedSize = useContext(ToolbarSizeContext);
  const size = itemSize === undefined ? inheritedSize : itemSize;

  return (
    <ToolbarPrimitive.Link
      data-slot="toolbar-link"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ size, variant }), className)}
      {...props}
      {...linkAttributes(props.href, props)}
    />
  );
};

const ToolbarInput = ({
  className,
  ...props
}: ToolbarPrimitive.Input.Props) => (
  <ToolbarPrimitive.Input
    data-slot="toolbar-input"
    className={cn(
      "control-size min-w-0 rounded-lg border surface-field text-field outline-none data-disabled:opacity-50",
      className
    )}
    {...props}
  />
);

const ToolbarSeparator = ({
  className,
  variant = "full",
  ...props
}: Omit<ToolbarPrimitive.Separator.Props, "render"> & {
  variant?: React.ComponentProps<typeof Separator>["variant"];
}) => (
  <ToolbarPrimitive.Separator
    data-slot="toolbar-separator"
    className={cn(
      "self-stretch data-horizontal:mx-1 data-vertical:my-1",
      className
    )}
    render={<Separator variant={variant} />}
    {...props}
  />
);

export {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarInput,
  ToolbarLink,
  ToolbarSeparator,
};
