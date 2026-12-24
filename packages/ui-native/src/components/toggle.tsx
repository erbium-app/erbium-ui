import { Toggle as TogglePrimitive } from "@erbium-ui/react-native/toggle";
import type { ToggleProps as TogglePrimitiveProps } from "@erbium-ui/react-native/toggle";

import { useJoinedClassName } from "#components/joined";
import { scoped } from "#components/text-scope";
import {
  buttonClassNames,
  buttonIconClassNames,
  heightOf,
  isIconSize,
} from "#lib/button-variants";
import type { ButtonSize } from "#lib/button-variants";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

interface ToggleProps extends Styled<TogglePrimitiveProps> {
  size?: ButtonSize | undefined;
  /** `default` is flat until it is on; `outline` always looks like a button. */
  variant?: "default" | "outline" | undefined;
}

/** A button that stays pressed. */
const Toggle = ({
  children,
  className,
  size = "default",
  variant = "default",
  ...props
}: ToggleProps) => {
  const joinedClassName = useJoinedClassName();

  const content = scoped(
    cn(
      "shrink-0 flex-row items-center justify-center rounded-lg text-foreground data-disabled:opacity-50",
      buttonClassNames[size],
      joinedClassName,
      className
    ),
    children,
    buttonIconClassNames[size]
  );

  return (
    <TogglePrimitive
      hitSlop={hitSlopFor(heightOf(size), isIconSize(size))}
      {...props}
      className={({ pressed }) =>
        cn(
          pressed || variant === "outline" ? "surface-control" : "surface-flat",
          content.className
        )
      }
    >
      {content.children}
    </TogglePrimitive>
  );
};

export { Toggle };

export type { ToggleProps };
