import { Button as ButtonPrimitive } from "@erbium-ui/react-native/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@erbium-ui/react-native/button";
import type { VariantProps } from "class-variance-authority";
import * as React from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";

import { useJoinedClassName } from "#components/joined";
import { scoped } from "#components/text-scope";
import { ButtonGroupContext } from "#lib/button-group-context";
import {
  buttonIconClassNames,
  buttonVariants,
  heightOf,
  isIconSize,
} from "#lib/button-variants";
import type { ButtonSize } from "#lib/button-variants";
import { hitSlopFor } from "#lib/hit-slop";
import type { Styled } from "#lib/types";
import { useButtonAction } from "#lib/use-button-action";
import type { ButtonActionOptions, ButtonState } from "#lib/use-button-action";
import { cn } from "#lib/utils";

import { Icon } from "./icon";
import { Spinner } from "./spinner";
import { Text } from "./text";

interface ButtonProps
  extends Omit<Styled<ButtonPrimitiveProps>, "onPress">, ButtonActionOptions {
  /** Shown beside the error icon and announced on failure. Announced as "Failed" by default. */
  errorLabel?: string | undefined;
  /** Shown beside the spinner and announced while loading. Announced as "Loading" by default. */
  loadingLabel?: string | undefined;
  size?: ButtonSize | undefined;
  /** Shown beside the check and announced on success. Announced as "Success" by default. */
  successLabel?: string | undefined;
  variant?: VariantProps<typeof buttonVariants>["variant"];
}

const announcements = {
  error: "Failed",
  loading: "Loading",
  success: "Success",
} as const;

const spinnerSizes = {
  default: "sm",
  icon: "sm",
  "icon-lg": "default",
  "icon-sm": "xs",
  "icon-xs": "xs",
  lg: "default",
  sm: "xs",
  xs: "xs",
} as const satisfies Record<ButtonSize, string>;

interface ResultProps {
  label: string | undefined;
  size: ButtonSize;
  state: Exclude<ButtonState, "idle">;
}

const Result = ({ label, size, state }: ResultProps) => (
  <View
    className="flex-row items-center justify-center gap-tight"
    style={StyleSheet.absoluteFill}
  >
    {state === "loading" ? (
      <Spinner accessible={false} size={spinnerSizes[size]} />
    ) : (
      <Icon name={state === "success" ? "check" : "alert-01"} />
    )}
    {label === undefined || isIconSize(size) ? null : (
      <Text numberOfLines={1}>{label}</Text>
    )}
  </View>
);

/**
 * A button. When `onPress` returns a promise, a spinner, then a check or an error icon, takes the
 * place of the label, and the change is announced. The label keeps its room, so the button keeps
 * its size.
 */
const Button = ({
  children,
  className,
  disabled = false,
  errorDuration,
  errorLabel,
  loadingLabel,
  onActionError,
  onPress,
  onStateChange,
  size: ownSize,
  state: stateProp,
  successDuration,
  successLabel,
  variant,
  ...props
}: ButtonProps) => {
  const group = React.useContext(ButtonGroupContext);
  const size = ownSize ?? group?.size ?? "default";

  const joinedClassName = useJoinedClassName();

  const { locked, press, state } = useButtonAction({
    state: stateProp,
    errorDuration,
    onActionError,
    onPress,
    onStateChange,
    successDuration,
  });

  const labels = {
    error: errorLabel,
    loading: loadingLabel,
    success: successLabel,
  };

  const label = state === "idle" ? undefined : labels[state];
  const message = state === "idle" ? "" : (label ?? announcements[state]);

  React.useEffect(() => {
    if (message !== "") {
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [message]);

  const content =
    state === "idle" ? (
      children
    ) : (
      <>
        <View className="flex-row items-center gap-tight opacity-0">
          {scoped("", children).children}
        </View>
        <Result label={label} size={size} state={state} />
      </>
    );

  return (
    <ButtonPrimitive
      aria-busy={state === "loading"}
      hitSlop={hitSlopFor(heightOf(size), isIconSize(size))}
      {...props}
      disabled={disabled || locked}
      onPress={press}
      {...scoped(
        cn(
          buttonVariants({ size, variant }),
          joinedClassName,
          // Busy is not unavailable: the button keeps its full strength.
          locked && !disabled && "data-disabled:opacity-100",
          className
        ),
        content,
        buttonIconClassNames[size]
      )}
    />
  );
};

export { Button };

export type { ButtonProps, ButtonSize, ButtonState };
