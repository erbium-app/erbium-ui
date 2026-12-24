import { OTPField as OTPFieldPrimitive } from "@erbium-ui/react-native/otp-field";
import type {
  OTPFieldInputProps as OTPFieldInputPrimitiveProps,
  OTPFieldRootProps,
} from "@erbium-ui/react-native/otp-field";
import * as React from "react";
import { Text, View } from "react-native";

import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Pulse } from "./pulse";
import { Separator } from "./separator";
import type { SeparatorProps } from "./separator";

/** The parts of a form library's field state that decide the status. TanStack Form's `meta` fits. */
interface OTPFieldValidation {
  isTouched: boolean;
  isValid: boolean;
  isValidating: boolean;
}

type OTPFieldStatus = "error" | "idle" | "loading" | "success";

const StatusContext = React.createContext<OTPFieldStatus>("idle");

const OTPFieldGroup = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn("flex-row items-center gap-related", className)}
  />
);

type OTPFieldInputProps = Omit<Styled<OTPFieldInputPrimitiveProps>, "children">;

/** One slot of the code. `index` is its place, from 0. */
const OTPFieldInput = ({ className, ...props }: OTPFieldInputProps) => {
  const status = React.useContext(StatusContext);

  return (
    <OTPFieldPrimitive.Input
      {...props}
      className={({ active }) =>
        cn(
          "size-control items-center justify-center rounded-lg surface-field data-disabled:opacity-50",
          active && "outline-2 outline-ring",
          status === "success" && "outline-1 outline-success",
          className
        )
      }
      data-invalid={status === "error" ? true : undefined}
    >
      {({ active, character, filled }) =>
        filled ? (
          <Pulse active={status === "loading"}>
            <Text
              className={cn(
                "text-field text-foreground",
                status === "loading" && "text-muted-foreground",
                status === "success" && "text-success-soft-foreground"
              )}
            >
              {character}
            </Text>
          </Pulse>
        ) : (
          active && <View className="h-4 w-px bg-foreground" />
        )
      }
    </OTPFieldPrimitive.Input>
  );
};

const OTPFieldSeparator = ({ className, ...props }: SeparatorProps) => (
  <Separator {...props} className={cn("w-3 self-center", className)} />
);

interface SlotsProps {
  groups: readonly number[];
}

const Slots = ({ groups }: SlotsProps) => {
  let next = 0;

  return groups.map((size) => {
    const start = next;
    next += size;

    return (
      <React.Fragment key={start}>
        {start > 0 ? <OTPFieldSeparator /> : null}
        <OTPFieldGroup>
          {Array.from({ length: size }, (_, offset) => (
            <OTPFieldInput index={start + offset} key={start + offset} />
          ))}
        </OTPFieldGroup>
      </React.Fragment>
    );
  });
};

const statusOf = (
  value: string | undefined,
  length: number,
  validation: OTPFieldValidation | undefined,
  verifiedValue: string | undefined
): OTPFieldStatus => {
  const isComplete = value?.length === length;

  if (validation?.isValidating === true && isComplete) {
    return "loading";
  }

  if (validation?.isTouched === true && !validation.isValid) {
    return "error";
  }

  return validation?.isValid === true && isComplete && value === verifiedValue
    ? "success"
    : "idle";
};

interface OTPFieldProps extends Styled<OTPFieldRootProps> {
  /** Parts the slots, as `[3, 3]` does for `123-456`. Children take its place. */
  groups?: readonly number[] | undefined;
  /** The state a form library keeps for the field. The code can be edited in every state. */
  validation?: OTPFieldValidation | undefined;
  /** The code that was found to be right. Being valid alone does not show success. */
  verifiedValue?: string | undefined;
}

/** A one-time code. It fills itself in from a message where the platform offers to. */
const OTPField = ({
  children,
  className,
  groups,
  length,
  validation,
  value,
  verifiedValue,
  ...props
}: OTPFieldProps) => {
  const status = statusOf(value, length, validation, verifiedValue);

  return (
    <StatusContext.Provider value={status}>
      <OTPFieldPrimitive.Root
        aria-busy={status === "loading"}
        {...props}
        className={cn(
          "flex-row items-center justify-center gap-related self-center",
          className
        )}
        length={length}
        value={value}
      >
        {children ?? <Slots groups={groups ?? [length]} />}
      </OTPFieldPrimitive.Root>
    </StatusContext.Provider>
  );
};

export { OTPField, OTPFieldGroup, OTPFieldInput, OTPFieldSeparator };

export type { OTPFieldInputProps, OTPFieldProps, OTPFieldValidation };
