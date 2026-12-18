// Base UI exports this as `PasswordFieldPreview` until it leaves preview; drop `Preview` here then.
import { PasswordFieldPreview as PasswordFieldPrimitive } from "@base-ui/react/password-field";

import { cn } from "#lib/utils";

import { Icon } from "./icon";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "./input-group";
import { StatefulIcon } from "./stateful-icon";

/*
 * A password input with a built-in show/hide toggle, composed from InputGroup and Base UI's
 * Password Field, which owns the behavior:
 * - The toggle is a pressed-state button named "Show password". The name stays the same in both
 *   states; `aria-pressed` says whether the password shows.
 * - A pointer press keeps focus, caret and selection in the input, so the field is not blurred
 *   (and a form field is not marked touched) by the toggle. A keyboard press leaves focus on the
 *   toggle.
 * - Submitting the surrounding form hides the password again, and resetting it restores the
 *   initial visibility, so a revealed value is never left as plain text.
 * - A shown password renders `autocomplete="off"`, so browsers do not save it.
 * - Disabling the root, or the surrounding Field, disables the toggle too. A read-only input can
 *   still be revealed.
 */

type PasswordInputRootProps = PasswordFieldPrimitive.Root.Props &
  Omit<
    React.ComponentProps<typeof InputGroup>,
    "children" | "defaultValue" | "id" | "onChange"
  > & {
    children?: React.ReactNode;
  };

/**
 * The InputGroup that frames the control and the toggle, with the state they share. It carries
 * `data-revealed` and the Field's validity attributes.
 */
const PasswordInputRoot = ({
  children,
  className,
  defaultRevealed,
  disabled,
  id,
  onRevealedChange,
  revealed,
  ...props
}: PasswordInputRootProps) => (
  <PasswordFieldPrimitive.Root
    defaultRevealed={defaultRevealed}
    disabled={disabled}
    id={id}
    onRevealedChange={onRevealedChange}
    revealed={revealed}
  >
    <PasswordFieldPrimitive.Group
      data-slot="password-input"
      className={className}
      render={<InputGroup {...props} />}
    >
      {children}
    </PasswordFieldPrimitive.Group>
  </PasswordFieldPrimitive.Root>
);

type PasswordInputControlProps = Omit<
  PasswordFieldPrimitive.Input.Props,
  "type"
>;

/**
 * The password `<input>`: `type="password"`, or `type="text"` while shown. It works with Field
 * like any input and defaults to `autoComplete="current-password"`; pass
 * `autoComplete="new-password"` on sign-up and password-change forms.
 */
const PasswordInputControl = ({
  className,
  ...props
}: PasswordInputControlProps) => (
  <PasswordFieldPrimitive.Input
    render={<InputGroupInput />}
    className={cn(className)}
    {...props}
  />
);

/** The toggle's icon: eye-off while hidden, eye while shown. Hidden from assistive technology. */
const PasswordInputIndicator = ({
  className,
  ...props
}: PasswordFieldPrimitive.ToggleIndicator.Props) => (
  <PasswordFieldPrimitive.ToggleIndicator
    render={(indicatorProps, { revealed }) => (
      <StatefulIcon
        {...indicatorProps}
        className={cn(indicatorProps.className, className)}
        state={revealed ? "revealed" : "hidden"}
        icons={{
          hidden: <Icon name="eye-off" />,
          revealed: <Icon name="eye" />,
        }}
      />
    )}
    {...props}
  />
);

type PasswordInputToggleProps = PasswordFieldPrimitive.Toggle.Props;

/** Shows or hides the password. Place it in an `InputGroupAddon`. */
const PasswordInputToggle = ({
  "aria-label": ariaLabel = "Show password",
  children,
  className,
  ...props
}: PasswordInputToggleProps) => (
  <PasswordFieldPrimitive.Toggle
    data-slot="password-input-toggle"
    aria-label={ariaLabel}
    render={
      <InputGroupButton
        size="icon-sm"
        // An invalid input paints the eye in the error color, like the label and border.
        className="group-has-[>[data-slot=input-group-control][aria-invalid=true]]/input-group:text-error [&_svg:not([class*='size-'])]:size-control-icon"
      />
    }
    className={className}
    {...props}
  >
    {children ?? <PasswordInputIndicator />}
  </PasswordFieldPrimitive.Toggle>
);

type PasswordInputProps = PasswordInputControlProps &
  Pick<
    PasswordInputRootProps,
    | "defaultRevealed"
    | "disabled"
    | "id"
    | "loading"
    | "onRevealedChange"
    | "revealed"
  > & {
    /** Class names for the InputGroup frame. `className` styles the input. */
    groupClassName?: string;
    /** Ref to the InputGroup frame, e.g. to animate the whole control. */
    groupRef?: React.Ref<HTMLFieldSetElement>;
    /** Accessible name of the toggle. Defaults to "Show password". */
    toggleLabel?: string;
  };

/** A password input with its show/hide toggle. Props go to the `<input>`. */
const PasswordInput = ({
  defaultRevealed,
  disabled,
  groupClassName,
  groupRef,
  id,
  loading,
  onRevealedChange,
  revealed,
  toggleLabel,
  ...props
}: PasswordInputProps) => (
  <PasswordInputRoot
    ref={groupRef}
    className={groupClassName}
    defaultRevealed={defaultRevealed}
    disabled={disabled}
    id={id}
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
  PasswordInputProps,
  PasswordInputRootProps,
  PasswordInputToggleProps,
};
