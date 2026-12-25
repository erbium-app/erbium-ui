import * as React from "react";
import { AccessibilityInfo, Platform } from "react-native";

import { joinSentences } from "#internal/join-sentences";
import { Part } from "#internal/part";
import type { TextPartProps, ViewPartProps, StateValues } from "#internal/part";

interface FieldState extends StateValues {
  disabled: boolean;
  invalid: boolean;
  required: boolean;
}

interface FieldRootProps extends ViewPartProps<FieldState> {
  /** Disables the control inside. @default false */
  disabled?: boolean | undefined;
  /** Marks the control as wrong and shows the error. @default false */
  invalid?: boolean | undefined;
  /** Tells screen readers that the control needs a value. @default false */
  required?: boolean | undefined;
  /** What screen readers add to the name of a required control. @default "required" */
  requiredLabel?: string | undefined;
}

type FieldLabelProps = TextPartProps<FieldState>;

type FieldDescriptionProps = TextPartProps<FieldState>;

interface FieldErrorProps extends TextPartProps<FieldState> {
  /** Shows the error whatever the field's state. By default it follows `invalid`. */
  match?: boolean | undefined;
}

type TextSlot = "label" | "description" | "error";

interface FieldContext {
  focus: () => void;
  labelId: string;
  registerFocus: (focus: () => void) => () => void;
  requiredLabel: string;
  setText: (slot: TextSlot, text: string | null) => void;
  state: FieldState;
  texts: Record<TextSlot, string | null>;
}

const Context = React.createContext<FieldContext | null>(null);
const noTexts = { description: null, error: null, label: null };
const initialState = { disabled: false, invalid: false, required: false };

/**
 * Groups a control with its label, description and error, and names the control after them. iOS
 * cannot point a control at another view's text, so the texts travel through the field.
 */
const Root = ({
  disabled = false,
  invalid = false,
  required = false,
  requiredLabel = "required",
  ...props
}: FieldRootProps) => {
  const labelId = React.useId();
  const control = React.useRef<(() => void) | null>(null);

  const [texts, setTexts] =
    React.useState<Record<TextSlot, string | null>>(noTexts);

  const setText = React.useCallback((slot: TextSlot, text: string | null) => {
    setTexts((current) =>
      current[slot] === text ? current : { ...current, [slot]: text }
    );
  }, []);

  const context = React.useMemo(
    () => ({
      focus: () => {
        if (!disabled) {
          control.current?.();
        }
      },
      registerFocus: (focus: () => void) => {
        control.current = focus;

        return () => {
          control.current = null;
        };
      },
      state: { disabled, invalid, required },
      labelId,
      requiredLabel,
      setText,
      texts,
    }),
    [disabled, invalid, labelId, required, requiredLabel, setText, texts]
  );

  return (
    <Context.Provider value={context}>
      <Part as="view" props={props} state={context.state} />
    </Context.Provider>
  );
};

/** The text of plain children, such as `Name` or `{count} left`. `null` for anything richer. */
const readText = (children: React.ReactNode): string | null => {
  const parts = React.Children.toArray(children);

  return parts.length > 0 && parts.every((part) => !React.isValidElement(part))
    ? // oxlint-disable-next-line typescript/no-base-to-string -- elements were ruled out above, so only strings and numbers are left.
      parts.join("")
    : null;
};

const useFieldText = (slot: TextSlot, text: string | null) => {
  const setText = React.useContext(Context)?.setText;

  React.useLayoutEffect(() => {
    setText?.(slot, text);

    return () => {
      setText?.(slot, null);
    };
  }, [setText, slot, text]);
};

/** The control's name. A press on it focuses the control. */
const Label = (props: FieldLabelProps) => {
  const field = React.useContext(Context);
  useFieldText("label", readText(props.children));

  return (
    <Part
      as="text"
      own={{
        id: field?.labelId,
        onPress: field?.focus,
        suppressHighlighting: true,
      }}
      props={props}
      state={field?.state ?? initialState}
    />
  );
};

const Description = (props: FieldDescriptionProps) => {
  const field = React.useContext(Context);
  useFieldText("description", readText(props.children));

  return <Part as="text" props={props} state={field?.state ?? initialState} />;
};

const VisibleError = (props: FieldErrorProps) => {
  const field = React.useContext(Context);
  const text = readText(props.children);
  useFieldText("error", text);

  // Android reads the live region. iOS has none, so the message is announced.
  React.useEffect(() => {
    if (Platform.OS === "ios" && text !== null) {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text]);

  return (
    <Part
      as="text"
      own={{ accessibilityLiveRegion: "polite" }}
      props={props}
      state={field?.state ?? initialState}
    />
  );
};

/** What is wrong with the value. Renders while the field is invalid. */
const ErrorText = ({ match, ...props }: FieldErrorProps) => {
  const field = React.useContext(Context);

  return (match ?? field?.state.invalid ?? false) ? (
    <VisibleError {...props} />
  ) : null;
};

interface FieldControl {
  /** Accessibility props that name the control after the field's texts. */
  props: Record<string, unknown>;
  state: FieldState;
}

/** Joins a control to the field around it. Outside a field it changes nothing. */
const useFieldControl = (focus?: () => void): FieldControl => {
  const field = React.useContext(Context);
  const registerFocus = field?.registerFocus;

  React.useEffect(
    () => (focus === undefined ? undefined : registerFocus?.(focus)),
    [focus, registerFocus]
  );

  if (field === null) {
    return { props: {}, state: initialState };
  }

  const { labelId, requiredLabel, state, texts } = field;

  const label =
    texts.label !== null && state.required
      ? `${texts.label}, ${requiredLabel}`
      : texts.label;

  const hint = joinSentences([texts.error, texts.description]);

  return {
    props: {
      accessibilityHint: hint === "" ? undefined : hint,
      // Only for a label that is more than text: with both, TalkBack reads the name twice.
      accessibilityLabelledBy: label === null ? labelId : undefined,
      "aria-label": label ?? undefined,
    },
    state,
  };
};

/** A control with its label, description and error. */
const Field = { Error: ErrorText, Description, Label, Root };

export { Field, useFieldControl };

export type {
  FieldControl,
  FieldDescriptionProps,
  FieldErrorProps,
  FieldLabelProps,
  FieldRootProps,
  FieldState,
};
