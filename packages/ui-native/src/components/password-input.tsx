import {
  PasswordField,
  usePasswordFieldInput,
} from "@erbium-ui/react-native/password-field";
import type {
  PasswordFieldRootProps,
  PasswordFieldToggleIndicatorProps,
  PasswordFieldToggleProps,
} from "@erbium-ui/react-native/password-field";
import type * as React from "react";

import type { Styled } from "#lib/types";

import { Icon } from "./icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "./input-group";
import type { InputGroupProps } from "./input-group";
import { StatefulIcon } from "./stateful-icon";

type PasswordInputRootProps = InputGroupProps &
  Omit<PasswordFieldRootProps, "children">;

/** Frames the input and the toggle, and holds whether the password shows. */
const PasswordInputRoot = ({
  defaultRevealed,
  disabled,
  onRevealedChange,
  revealed,
  ...props
}: PasswordInputRootProps) => (
  <PasswordField.Root
    defaultRevealed={defaultRevealed}
    disabled={disabled}
    onRevealedChange={onRevealedChange}
    revealed={revealed}
  >
    <PasswordField.Group render={<InputGroup {...props} />} />
  </PasswordField.Root>
);

type PasswordInputControlProps = Omit<
  React.ComponentProps<typeof InputGroupInput>,
  "disabled" | "secureTextEntry"
>;

/**
 * The input. Autofill offers the saved password; pass `autoComplete="new-password"` where people
 * choose one.
 */
const PasswordInputControl = (props: PasswordInputControlProps) => (
  <InputGroupInput {...usePasswordFieldInput()} {...props} />
);

type PasswordInputIndicatorProps = Omit<
  Styled<PasswordFieldToggleIndicatorProps>,
  "children" | "render"
>;

const icons = {
  hidden: <Icon name="eye-off" />,
  revealed: <Icon name="eye" />,
};

/** The toggle's icon: an eye while the password shows, a crossed one while it is hidden. */
const PasswordInputIndicator = (props: PasswordInputIndicatorProps) => (
  <PasswordField.ToggleIndicator
    {...props}
    render={(indicator, { revealed }) => (
      <StatefulIcon
        {...indicator}
        icons={icons}
        state={revealed ? "revealed" : "hidden"}
      />
    )}
  />
);

type PasswordInputToggleProps = Styled<PasswordFieldToggleProps>;

/** Shows or hides the password. Place it in an `InputGroupAddon`. */
const PasswordInputToggle = ({
  children,
  ...props
}: PasswordInputToggleProps) => (
  <PasswordField.Toggle render={<InputGroupButton size="icon-sm" />} {...props}>
    {children ?? <PasswordInputIndicator />}
  </PasswordField.Toggle>
);

interface PasswordInputProps
  extends
    PasswordInputControlProps,
    Pick<
      PasswordInputRootProps,
      | "defaultRevealed"
      | "disabled"
      | "loading"
      | "onRevealedChange"
      | "revealed"
    > {
  /** Styles the surface. `className` styles the input. */
  groupClassName?: string | undefined;
  /** The name of the toggle. @default "Show password" */
  toggleLabel?: string | undefined;
}

/** A password with a button that shows it. Props go to the input. */
const PasswordInput = ({
  defaultRevealed,
  disabled,
  groupClassName,
  loading,
  onRevealedChange,
  revealed,
  toggleLabel,
  ...props
}: PasswordInputProps) => (
  <PasswordInputRoot
    className={groupClassName}
    defaultRevealed={defaultRevealed}
    disabled={disabled}
    loading={loading}
    onRevealedChange={onRevealedChange}
    revealed={revealed}
  >
    <PasswordInputControl {...props} />
    <InputGroupAddon align="inline-end">
      <PasswordInputToggle aria-label={toggleLabel} />
    </InputGroupAddon>
  </PasswordInputRoot>
);

export {
  PasswordInput,
  PasswordInputControl,
  PasswordInputIndicator,
  PasswordInputRoot,
  PasswordInputToggle,
};

export type {
  PasswordInputControlProps,
  PasswordInputIndicatorProps,
  PasswordInputProps,
  PasswordInputRootProps,
  PasswordInputToggleProps,
};
