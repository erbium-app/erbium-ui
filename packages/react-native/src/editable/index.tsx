import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { createChangeDetails } from "#internal/change-details";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextInputPartProps,
  ViewPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";

/** What committed the draft. */
type EditableSubmitReason = "blur" | "enter" | "submit-press";

/** What discarded the draft. */
type EditableCancelReason = "blur" | "cancel-press";

type EditableEditingReason =
  | "preview-press"
  | "trigger-press"
  | EditableCancelReason
  | EditableSubmitReason;

type EditableSubmitDetails = ChangeDetails<EditableSubmitReason>;

type EditableCancelDetails = ChangeDetails<EditableCancelReason>;

type EditableEditingChangeDetails = ChangeDetails<EditableEditingReason>;

interface EditableState extends StateValues {
  disabled: boolean;
  editing: boolean;
  /** The committed value is empty. */
  empty: boolean;
  readOnly: boolean;
}

interface EditableContextValue {
  cancel: (reason: EditableCancelReason, event?: GestureResponderEvent) => void;
  draft: string;
  edit: (
    reason: "preview-press" | "trigger-press",
    event: GestureResponderEvent
  ) => void;
  maxLength: number | undefined;
  placeholder: string | undefined;
  selectOnEdit: boolean;
  setDraft: (draft: string) => void;
  state: EditableState;
  submit: (reason: EditableSubmitReason, event?: GestureResponderEvent) => void;
  value: string;
}

const [Context, useEditable] =
  createPartContext<EditableContextValue>("Editable.Root");

interface EditableRootProps extends ViewPartProps<EditableState> {
  /** @default false */
  defaultEditing?: boolean | undefined;
  /** @default "" */
  defaultValue?: string | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  editing?: boolean | undefined;
  maxLength?: number | undefined;
  /** Runs when the draft is discarded. */
  onCancel?: ((details: EditableCancelDetails) => void) | undefined;
  /** Runs when editing starts or ends. `details.cancel()` keeps the current mode. */
  onEditingChange?:
    | ((editing: boolean, details: EditableEditingChangeDetails) => void)
    | undefined;
  /** Runs on every commit, also when the value did not change. */
  onSubmit?:
    | ((value: string, details: EditableSubmitDetails) => void)
    | undefined;
  /** Runs when a commit changes the value. `details.cancel()` rejects it and keeps editing. */
  onValueChange?:
    | ((value: string, details: EditableSubmitDetails) => void)
    | undefined;
  placeholder?: string | undefined;
  /** @default false */
  readOnly?: boolean | undefined;
  /** Selects the text when editing starts. Otherwise the caret goes to the end. @default true */
  selectOnEdit?: boolean | undefined;
  /** What commits the draft. Leaving the input cancels when it does not commit. @default "both" */
  submitMode?: "blur" | "both" | "enter" | "none" | undefined;
  /** The committed value. */
  value?: string | undefined;
}

/** Holds the value, the draft and whether it is being edited. */
const Root = ({
  defaultEditing = false,
  defaultValue = "",
  disabled = false,
  editing: editingProp,
  maxLength,
  onCancel,
  onEditingChange,
  onSubmit,
  onValueChange,
  placeholder,
  readOnly = false,
  selectOnEdit = true,
  submitMode = "both",
  value: valueProp,
  ...props
}: EditableRootProps) => {
  const [value, setValue] = useControlledState<string, EditableSubmitReason>({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });

  const [editing, setEditing] = useControlledState<
    boolean,
    EditableEditingReason
  >({
    defaultValue: defaultEditing,
    onChange: onEditingChange,
    value: editingProp,
  });

  const [draft, setDraft] = React.useState(value);

  const state = React.useMemo(
    () => ({ disabled, editing, empty: value === "", readOnly }),
    [disabled, editing, readOnly, value]
  );

  const cancel: EditableContextValue["cancel"] = (reason, event) => {
    const details = createChangeDetails(reason, event);
    onCancel?.(details);

    if (!details.isCanceled) {
      setDraft(value);
      setEditing(false, reason, event);
    }
  };

  // The return key and leaving commit only when the submit mode includes them.
  const submit: EditableContextValue["submit"] = (reason, event) => {
    if (disabled || readOnly) {
      return;
    }

    if (
      reason !== "submit-press" &&
      submitMode !== "both" &&
      submitMode !== reason
    ) {
      if (reason === "blur") {
        cancel("blur", event);
      }

      return;
    }

    if (setValue(draft, reason, event)) {
      onSubmit?.(draft, createChangeDetails(reason, event));
      setEditing(false, reason, event);
    }
  };

  return (
    <Context.Provider
      // oxlint-disable-next-line react-doctor/context-provider-value-from-unmemoized-local-literal -- every part shows the draft, so all of them change with each letter anyway.
      value={{
        cancel,
        draft,
        edit: (reason, event) => {
          setDraft(value);
          setEditing(true, reason, event);
        },
        maxLength,
        placeholder,
        selectOnEdit,
        setDraft,
        state,
        submit,
        value,
      }}
    >
      <Part as="view" props={props} state={state} />
    </Context.Provider>
  );
};

type EditablePreviewProps = Omit<
  PressablePartProps<EditableState>,
  "children"
> & {
  /** Draws the value, or the placeholder while there is none. */
  children: (text: string, state: EditableState) => React.ReactNode;
};

/** The value as text. A press starts editing. It renders nothing meanwhile. */
const Preview = ({ children, ...props }: EditablePreviewProps) => {
  const {
    edit,
    placeholder = "",
    state,
    value,
  } = useEditable("Editable.Preview");

  const isLocked = state.disabled || state.readOnly;

  return state.editing ? null : (
    <Part
      as="pressable"
      own={{
        accessibilityHint: isLocked ? undefined : "Edits the text",
        children: children(state.empty ? placeholder : value, state),
        disabled: isLocked,
        onPress: (event: GestureResponderEvent) => {
          edit("preview-press", event);
        },
        role: isLocked ? undefined : "button",
      }}
      props={props}
      state={state}
    />
  );
};

type EditableInputProps = Omit<
  TextInputPartProps<EditableState>,
  "defaultValue" | "value"
>;

/** Edits the draft. It renders, and takes focus, only while editing. */
const Input = (props: EditableInputProps) => {
  const {
    draft,
    maxLength,
    placeholder,
    selectOnEdit,
    setDraft,
    state,
    submit,
  } = useEditable("Editable.Input");

  // The return key commits, and closing the keyboard then blurs: the edit has ended by then.
  const ended = React.useRef(false);

  React.useEffect(() => {
    ended.current = !state.editing;
  }, [state.editing]);

  return state.editing ? (
    <Part
      as="input"
      own={{
        autoFocus: !state.disabled && !state.readOnly,
        editable: !state.disabled && !state.readOnly,
        "aria-disabled": state.disabled,
        maxLength,
        onBlur: () => {
          if (!ended.current) {
            submit("blur");
          }
        },
        onChangeText: setDraft,
        onSubmitEditing: () => {
          submit("enter");
        },
        placeholder,
        returnKeyType: "done",
        selectTextOnFocus: selectOnEdit,
        submitBehavior: "submit",
        value: draft,
      }}
      props={props}
      state={state}
    />
  ) : null;
};

type EditableButtonProps = PressablePartProps<EditableState>;

/** A button that starts editing. It renders nothing meanwhile. */
const Trigger = (props: EditableButtonProps) => {
  const { edit, state } = useEditable("Editable.Trigger");

  return state.editing ? null : (
    <Part
      as="pressable"
      own={{
        disabled: state.disabled || state.readOnly,
        onPress: (event: GestureResponderEvent) => {
          edit("trigger-press", event);
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** A button that commits the draft. It renders only while editing. */
const Submit = (props: EditableButtonProps) => {
  const { state, submit } = useEditable("Editable.Submit");

  return state.editing ? (
    <Part
      as="pressable"
      own={{
        disabled: state.disabled || state.readOnly,
        onPress: (event: GestureResponderEvent) => {
          submit("submit-press", event);
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  ) : null;
};

/** A button that discards the draft. It renders only while editing. */
const Cancel = (props: EditableButtonProps) => {
  const { cancel, state } = useEditable("Editable.Cancel");

  return state.editing ? (
    <Part
      as="pressable"
      own={{
        onPress: (event: GestureResponderEvent) => {
          cancel("cancel-press", event);
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  ) : null;
};

/** Text that becomes an input in place. */
const Editable = { Cancel, Input, Preview, Root, Submit, Trigger };

export { Editable };

export type {
  EditableButtonProps,
  EditableCancelDetails,
  EditableCancelReason,
  EditableEditingChangeDetails,
  EditableEditingReason,
  EditableInputProps,
  EditablePreviewProps,
  EditableRootProps,
  EditableState,
  EditableSubmitDetails,
  EditableSubmitReason,
};
