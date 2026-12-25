import { useFieldControl } from "@erbium-ui/react-native/field";
import { Input as InputPrimitive } from "@erbium-ui/react-native/input";
import type { InputProps as InputPrimitiveProps } from "@erbium-ui/react-native/input";
import * as React from "react";
import { Pressable } from "react-native";
import type { TextInput } from "react-native";

import { scoped } from "#components/text-scope";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Spinner } from "./spinner";
import { Text } from "./text";
import type { TextProps } from "./text";

type InputElement = React.ComponentRef<typeof TextInput>;

interface InputGroupContextValue {
  focus: () => void;
  inputRef: React.RefObject<InputElement | null>;
}

const InputGroupContext = React.createContext<InputGroupContextValue | null>(
  null
);

interface InputGroupProps extends BoxProps {
  /** @default false */
  loading?: boolean | undefined;
}

/** An input with things beside it, on one surface. */
const InputGroup = ({
  children,
  className,
  loading = false,
  ...props
}: InputGroupProps) => {
  const inputRef = React.useRef<InputElement>(null);
  const { state } = useFieldControl();

  const context = React.useMemo(
    () => ({
      focus: () => {
        inputRef.current?.focus();
      },
      inputRef,
    }),
    []
  );

  return (
    <InputGroupContext.Provider value={context}>
      <Box
        aria-busy={loading}
        data-disabled={state.disabled}
        data-invalid={state.invalid}
        {...props}
        className={cn(
          "min-h-control w-full flex-row flex-wrap items-center rounded-lg surface-field data-disabled:opacity-50",
          className
        )}
      >
        {loading ? (
          <InputGroupAddon>
            <Spinner accessible={false} size="sm" />
          </InputGroupAddon>
        ) : null}
        {children}
      </Box>
    </InputGroupContext.Provider>
  );
};

// Beside the input, the padding would make the group taller than an `Input`.
const addonAligns = {
  "block-end": { className: "w-full px-2.5 pb-2" },
  "block-start": { className: "w-full px-2.5 pt-2" },
  "inline-end": { className: "py-0 pe-2" },
  "inline-start": { className: "py-0 ps-2" },
};

interface InputGroupAddonProps extends BoxProps {
  /** Which side of the input it stands on. Write it on that side of the input. */
  align?: keyof typeof addonAligns | undefined;
}

/** Something beside the input. A touch on it that nothing else takes focuses the input. */
const InputGroupAddon = ({
  align = "inline-start",
  children,
  className,
  iconClassName = "size-4",
  ...props
}: InputGroupAddonProps) => {
  const group = React.useContext(InputGroupContext);

  return (
    <Pressable
      accessible={false}
      focusable={false}
      onPress={group?.focus}
      {...props}
      {...scoped(
        cn(
          "flex-row items-center gap-related py-1 text-control-sm text-muted-foreground",
          addonAligns[align].className,
          className
        ),
        children,
        iconClassName
      )}
    />
  );
};

const InputGroupButton = ({
  className,
  size = "xs",
  variant = "ghost",
  ...props
}: ButtonProps) => (
  <Button
    size={size}
    variant={variant}
    {...props}
    className={cn("-me-1 rounded-md", className)}
  />
);

const InputGroupText = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

type InputGroupInputProps = Omit<Styled<InputPrimitiveProps>, "children">;

/** The input. The group draws the surface. */
const InputGroupInput = ({
  className,
  ref,
  ...props
}: InputGroupInputProps) => {
  const group = React.useContext(InputGroupContext);
  const own = group?.inputRef;

  const attach = React.useCallback(
    (input: InputElement | null) => {
      if (own !== undefined) {
        // oxlint-disable-next-line react/immutability -- the group shares this ref so an addon can focus the input.
        own.current = input;
      }
    },
    [own]
  );

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion, typescript/non-nullable-type-assertion-style, anti-slop/require-safety-comment-for-type-assertion -- the input has mounted when React reads the handle.
  React.useImperativeHandle(ref, () => own?.current as InputElement, [own]);

  return (
    <InputPrimitive
      cursorColorClassName="accent-foreground"
      placeholderTextColorClassName="accent-muted-foreground"
      ref={attach}
      selectionColorClassName="accent-selection"
      {...props}
      className={cn(
        "control-size min-w-16 flex-1 text-field text-foreground",
        className
      )}
    />
  );
};

const InputGroupTextarea = ({ className, ...props }: InputGroupInputProps) => (
  <InputGroupInput
    multiline
    textAlignVertical="top"
    {...props}
    className={cn("min-h-16 py-related", className)}
  />
);

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
};

export type { InputGroupAddonProps, InputGroupInputProps, InputGroupProps };
