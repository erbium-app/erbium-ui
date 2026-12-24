import * as React from "react";

import {
  JoinedChildren,
  JoinedContext,
  useJoinedClassName,
} from "#components/joined";
import { ButtonGroupContext } from "#lib/button-group-context";
import type { ButtonSize } from "#lib/button-variants";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Separator } from "./separator";
import type { SeparatorProps } from "./separator";

interface ButtonGroupProps extends BoxProps {
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical" | undefined;
  /** The size of every button inside that sets none. */
  size?: ButtonSize | undefined;
}

/** Buttons, and the inputs and selects among them, joined into one shape. */
const ButtonGroup = ({
  children,
  className,
  orientation = "horizontal",
  size,
  ...props
}: ButtonGroupProps) => {
  const outer = React.useContext(ButtonGroupContext);
  const resolved = size ?? outer?.size;
  const context = React.useMemo(() => ({ size: resolved }), [resolved]);

  const holdsGroups = React.Children.toArray(children).some(
    (child) => React.isValidElement(child) && child.type === ButtonGroup
  );

  return (
    <ButtonGroupContext.Provider value={context}>
      <Box
        role="group"
        {...props}
        className={cn(
          // The rims are drawn outside the buttons, so a pixel between them holds the shared one.
          "items-stretch self-start",
          holdsGroups ? "gap-related" : "gap-px",
          orientation === "horizontal" ? "flex-row" : "flex-col",
          className
        )}
      >
        {holdsGroups ? (
          <JoinedContext.Provider value={null}>
            {children}
          </JoinedContext.Provider>
        ) : (
          <JoinedChildren orientation={orientation}>{children}</JoinedChildren>
        )}
      </Box>
    </ButtonGroupContext.Provider>
  );
};

const ButtonGroupText = ({ className, ...props }: BoxProps) => (
  <Box
    iconClassName="size-control-icon"
    {...props}
    className={cn(
      "flex-row items-center gap-related rounded-lg surface-frame px-control-inset text-control-sm text-muted-foreground",
      useJoinedClassName(),
      className
    )}
  />
);

const ButtonGroupSeparator = ({
  orientation = "vertical",
  ...props
}: SeparatorProps) => <Separator orientation={orientation} {...props} />;

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText };

export type { ButtonGroupProps };
