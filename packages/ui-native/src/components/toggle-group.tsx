import { ToggleGroup as ToggleGroupPrimitive } from "@erbium-ui/react-native/toggle-group";
import type { ToggleGroupProps as ToggleGroupPrimitiveProps } from "@erbium-ui/react-native/toggle-group";
import * as React from "react";

import { JoinedChildren } from "#components/joined";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Toggle } from "./toggle";
import type { ToggleProps } from "./toggle";

const ToggleGroupContext = React.createContext<
  Pick<ToggleProps, "size" | "variant">
>({});

interface ToggleGroupProps
  extends
    Styled<ToggleGroupPrimitiveProps>,
    Pick<ToggleProps, "size" | "variant"> {
  /** The room between toggles, in steps of 4 points. `0` joins them into one shape. @default 2 */
  spacing?: number | undefined;
}

/** Toggles that share a value. One can be on, or several with `multiple`. */
const ToggleGroup = ({
  children,
  className,
  orientation = "horizontal",
  size,
  spacing = 2,
  style,
  variant,
  ...props
}: ToggleGroupProps) => {
  const context = React.useMemo(() => ({ size, variant }), [size, variant]);

  return (
    <ToggleGroupPrimitive
      {...props}
      className={cn(
        "self-start",
        orientation === "horizontal"
          ? "flex-row items-center"
          : "items-stretch",
        className
      )}
      orientation={orientation}
      // Joined toggles keep a pixel for the rim they share.
      style={[{ gap: spacing === 0 ? 1 : spacing * 4 }, style]}
    >
      <ToggleGroupContext.Provider value={context}>
        {spacing === 0 ? (
          <JoinedChildren orientation={orientation}>{children}</JoinedChildren>
        ) : (
          children
        )}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive>
  );
};

const ToggleGroupItem = ({ size, variant, ...props }: ToggleProps) => {
  const group = React.useContext(ToggleGroupContext);

  return (
    <Toggle
      size={size ?? group.size}
      variant={group.variant ?? variant}
      {...props}
    />
  );
};

export { ToggleGroup, ToggleGroupItem };

export type { ToggleGroupProps };
