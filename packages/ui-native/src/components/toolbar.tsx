import { Toolbar as ToolbarPrimitive } from "@erbium-ui/react-native/toolbar";
import type {
  ToolbarGroupProps as ToolbarGroupPrimitiveProps,
  ToolbarRootProps,
} from "@erbium-ui/react-native/toolbar";
import * as React from "react";

import { scoped } from "#components/text-scope";
import { ButtonGroupContext } from "#lib/button-group-context";
import type { ButtonSize } from "#lib/button-variants";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Input } from "./input";
import type { InputProps } from "./input";
import { useOpenLink } from "./link";
import type { LinkTarget } from "./link";
import { Separator } from "./separator";

interface ToolbarProps extends Styled<ToolbarRootProps> {
  /** The size of every button inside that sets none. */
  size?: ButtonSize | undefined;
}

/** Actions on one thing, in a row. */
const Toolbar = ({
  children,
  className,
  orientation = "horizontal",
  size,
  ...props
}: ToolbarProps) => {
  const context = React.useMemo(() => ({ size }), [size]);

  return (
    <ButtonGroupContext.Provider value={context}>
      <ToolbarPrimitive.Root
        {...props}
        orientation={orientation}
        {...scoped(
          cn(
            "gap-tight self-start rounded-xl surface-panel p-1 text-foreground",
            orientation === "horizontal"
              ? "flex-row items-center"
              : "items-stretch",
            className
          ),
          children
        )}
      />
    </ButtonGroupContext.Provider>
  );
};

interface ToolbarGroupProps extends Styled<ToolbarGroupPrimitiveProps> {
  size?: ButtonSize | undefined;
}

const ToolbarGroup = ({ className, size, ...props }: ToolbarGroupProps) => {
  const toolbar = React.useContext(ButtonGroupContext);
  const resolved = size ?? toolbar?.size;
  const context = React.useMemo(() => ({ size: resolved }), [resolved]);

  return (
    <ButtonGroupContext.Provider value={context}>
      <ToolbarPrimitive.Group
        {...props}
        className={({ orientation }) =>
          cn(
            "gap-joined",
            orientation === "horizontal"
              ? "flex-row items-center"
              : "items-stretch",
            className
          )
        }
      />
    </ButtonGroupContext.Provider>
  );
};

/** A button of the toolbar. It is off while the toolbar or its group is. */
const ToolbarButton = ({
  disabled,
  variant = "ghost",
  ...props
}: ButtonProps) => (
  <ToolbarPrimitive.Button
    disabled={disabled}
    render={<Button variant={variant} {...props} />}
  />
);

/** A button of the toolbar that leads somewhere, as `Link` does. */
const ToolbarLink = ({
  href,
  onPress,
  ...props
}: ButtonProps & Pick<LinkTarget, "href">) => (
  <ToolbarButton
    role="link"
    {...props}
    onPress={useOpenLink({ href, onPress })}
  />
);

const ToolbarInput = ({ className, ...props }: InputProps) => (
  <Input {...props} className={cn("w-auto min-w-24 shrink", className)} />
);

/** A line across the toolbar. */
const ToolbarSeparator = ({
  className,
}: {
  className?: string | undefined;
}) => (
  <ToolbarPrimitive.Separator
    render={(_, { orientation }) => (
      <Separator
        className={cn(orientation === "vertical" ? "mx-1" : "my-1", className)}
        orientation={orientation}
      />
    )}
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

export type { ToolbarGroupProps, ToolbarProps };
