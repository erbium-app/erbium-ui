import { clamp } from "@erbium/core/number";
import * as React from "react";
import { AccessibilityInfo, Platform } from "react-native";
import type { GestureResponderEvent, KeyboardTypeOptions } from "react-native";

import { useFieldControl } from "#field/index";
import { Input as InputPrimitive } from "#input/index";
import type { InputProps } from "#input/index";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  ViewPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";
import { useStableCallback } from "#internal/use-stable-callback";

import {
  editNumber,
  formatNumber,
  maxFractionDigits,
  parseNumber,
  roundTo,
  stepNumber,
} from "./core";

type NumberFieldChangeReason =
  | "decrement-press"
  | "increment-press"
  | "input-blur"
  | "input-change"
  | "input-clear";

type NumberFieldChangeDetails = ChangeDetails<NumberFieldChangeReason>;

interface NumberFieldState extends StateValues {
  disabled: boolean;
  invalid: boolean;
  readOnly: boolean;
}

interface NumberFieldRootProps extends ViewPartProps<NumberFieldState> {
  /** Keeps typed numbers outside `min` and `max`, to show an error for them. @default false */
  allowOutOfRange?: boolean | undefined;
  defaultValue?: number | null | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** How the number shows while it is not being edited. */
  format?: Intl.NumberFormatOptions | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  /** By default the language of the device. */
  locale?: Intl.LocalesArgument | undefined;
  max?: number | undefined;
  /** With a minimum of 0 or more, the keyboard is a number pad. */
  min?: number | undefined;
  /** Runs on every keystroke and step. */
  onValueChange?:
    | ((value: number | null, details: NumberFieldChangeDetails) => void)
    | undefined;
  /** Runs when the input loses focus and when a press on a button ends. */
  onValueCommitted?: ((value: number | null) => void) | undefined;
  /** Shows the value and keeps it. @default false */
  readOnly?: boolean | undefined;
  /** Steps to multiples of `step`, counted from `min`. @default false */
  snapOnStep?: boolean | undefined;
  /** How much a press on a button changes. @default 1 */
  step?: number | undefined;
  /** The number, or `null` for an empty field. */
  value?: number | null | undefined;
}

type NumberFieldGroupProps = ViewPartProps<NumberFieldState>;

type NumberFieldInputProps = Omit<
  InputProps,
  "defaultValue" | "disabled" | "invalid" | "onValueChange" | "value"
>;

type NumberFieldStepProps = Omit<
  PressablePartProps<NumberFieldState>,
  "disabled"
>;

interface NumberFieldContext {
  atMax: boolean;
  atMin: boolean;
  blur: () => void;
  change: (text: string) => void;
  commit: () => void;
  focus: () => void;
  formatted: string;
  keyboardType: KeyboardTypeOptions;
  state: NumberFieldState;
  /** Changes the value by a step. Returns whether another could follow. */
  step: (direction: -1 | 1, event: GestureResponderEvent) => boolean;
  text: string;
}

const [Context, useNumberField] =
  createPartContext<NumberFieldContext>("NumberField.Root");

/** What is being typed, and the value it stood for. */
interface Draft {
  text: string;
  value: number | null;
}

const keyboardFor = (min: number, fractionDigits: number) => {
  if (min < 0) {
    // The number pads of iOS have no minus.
    return Platform.OS === "ios" ? "numbers-and-punctuation" : "numeric";
  }

  return fractionDigits === 0 ? "number-pad" : "decimal-pad";
};

/** Holds a number. It shows formatted at rest, and as plain digits while it is edited. */
const Root = ({
  allowOutOfRange = false,
  defaultValue = null,
  disabled = false,
  format,
  invalid = false,
  locale,
  max = Infinity,
  min = -Infinity,
  onValueChange,
  onValueCommitted,
  readOnly = false,
  snapOnStep = false,
  step: stepSize = 1,
  value: valueProp,
  ...props
}: NumberFieldRootProps) => {
  const field = useFieldControl();
  const [draft, setDraft] = React.useState<Draft | null>(null);

  const [value, setValue] = useControlledState<
    number | null,
    NumberFieldChangeReason
  >({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });

  // The latest value, for steps and commits that run before React has rendered the last change.
  const latest = React.useRef(value);

  // After every render, as an owner may have refused the change.
  React.useLayoutEffect(() => {
    latest.current = value;
  });

  const request = (
    next: number | null,
    reason: NumberFieldChangeReason,
    event?: GestureResponderEvent
  ) => {
    const stood = setValue(next, reason, event);

    if (stood) {
      latest.current = next;
    }

    return stood;
  };

  const limit = (next: number) =>
    allowOutOfRange ? next : clamp(next, min, max);

  const formatted = formatNumber(value, locale, format);
  const isDisabled = disabled || field.state.disabled;

  const state = {
    disabled: isDisabled,
    invalid: invalid || field.state.invalid,
    readOnly,
  };

  // The draft gives way once the value is no longer the one it stood for, as after a step.
  const edited =
    draft?.value === value ? draft?.text : editNumber(value, locale, format);

  const context: NumberFieldContext = {
    atMax: value !== null && value >= max,
    atMin: value !== null && value <= min,
    blur: () => {
      setDraft(null);

      if (value !== null && format?.maximumFractionDigits !== undefined) {
        const places =
          maxFractionDigits(locale, format) +
          (format.style === "percent" ? 2 : 0);

        request(limit(roundTo(value, places)), "input-blur");
      }

      onValueCommitted?.(latest.current);
    },
    change: (text) => {
      if (text.trim() === "") {
        setDraft({ text, value: null });
        request(null, "input-clear");

        return;
      }

      const parsed = parseNumber(text, locale, format);
      const next = parsed === null ? value : limit(parsed);
      setDraft({ text, value: next });
      request(next, "input-change");
    },
    commit: () => {
      onValueCommitted?.(latest.current);
    },
    focus: () => {
      setDraft({ text: editNumber(value, locale, format), value });
    },
    keyboardType: keyboardFor(
      allowOutOfRange ? -Infinity : min,
      maxFractionDigits(locale, format)
    ),
    step: (direction, event) => {
      const next = stepNumber(latest.current, {
        snap: snapOnStep,
        step: stepSize,
        direction,
        max,
        min,
      });

      const stood = request(
        next,
        direction === 1 ? "increment-press" : "decrement-press",
        event
      );

      if (stood) {
        AccessibilityInfo.announceForAccessibility(
          formatNumber(next, locale, format)
        );
      }

      return stood && next > min && next < max;
    },
    text: draft === null ? formatted : (edited ?? ""),
    formatted,
    state,
  };

  return (
    <Context.Provider value={context}>
      <Part as="view" props={props} state={state} />
    </Context.Provider>
  );
};

/** Frames the input and its buttons. */
const Group = (props: NumberFieldGroupProps) => (
  <Part
    as="view"
    own={{ role: "group" }}
    props={props}
    state={useNumberField("NumberField.Group").state}
  />
);

const Input = ({ onBlur, onFocus, ...props }: NumberFieldInputProps) => {
  const { blur, change, focus, keyboardType, state, text } =
    useNumberField("NumberField.Input");

  return (
    <InputPrimitive
      keyboardType={keyboardType}
      // `readOnly={false}` would make a disabled input editable.
      readOnly={state.readOnly || undefined}
      {...props}
      disabled={state.disabled}
      invalid={state.invalid}
      onBlur={(event) => {
        onBlur?.(event);
        blur();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        focus();
      }}
      onValueChange={change}
      value={text}
    />
  );
};

const holdDelay = 400;
const holdInterval = 60;

interface StepButtonProps {
  direction: -1 | 1;
  label: string;
  part: string;
  props: NumberFieldStepProps;
}

/** A press changes the value once; holding it keeps changing it. */
const StepButton = ({ direction, label, part, props }: StepButtonProps) => {
  const { atMax, atMin, commit, formatted, state, step } = useNumberField(part);
  const timer = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const stepLatest = useStableCallback(step);
  const commitLatest = useStableCallback(commit);

  const stop = React.useCallback(() => {
    if (timer.current !== null) {
      clearInterval(timer.current);
      timer.current = null;
      commitLatest();
    }
  }, [commitLatest]);

  React.useEffect(
    () => () => {
      if (timer.current !== null) {
        clearInterval(timer.current);
      }
    },
    []
  );

  const isDisabled =
    state.disabled || state.readOnly || (direction === 1 ? atMax : atMin);

  React.useEffect(() => {
    if (isDisabled) {
      stop();
    }
  }, [isDisabled, stop]);

  return (
    <Part
      as="pressable"
      own={{
        "aria-label": label,
        accessibilityValue: { text: formatted },
        delayLongPress: holdDelay,
        disabled: isDisabled,
        onLongPress: (event: GestureResponderEvent) => {
          timer.current = setInterval(() => {
            if (!stepLatest(direction, event)) {
              stop();
            }
          }, holdInterval);
        },
        onPress: (event: GestureResponderEvent) => {
          step(direction, event);
          commit();
        },
        onPressOut: stop,
        role: "button",
      }}
      props={props}
      state={{ ...state, disabled: isDisabled }}
    />
  );
};

const Increment = (props: NumberFieldStepProps) => (
  <StepButton
    direction={1}
    label="Increase"
    part="NumberField.Increment"
    props={props}
  />
);

const Decrement = (props: NumberFieldStepProps) => (
  <StepButton
    direction={-1}
    label="Decrease"
    part="NumberField.Decrement"
    props={props}
  />
);

/** A number, typed or changed in steps. */
const NumberField = { Decrement, Group, Increment, Input, Root };

export { NumberField };

export type {
  NumberFieldChangeDetails,
  NumberFieldGroupProps,
  NumberFieldInputProps,
  NumberFieldRootProps,
  NumberFieldState,
  NumberFieldStepProps,
};
