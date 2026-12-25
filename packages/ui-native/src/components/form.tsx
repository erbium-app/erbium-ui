import { Radio, RadioGroup } from "@erbium-ui/react-native/radio-group";
import { useStepperFormGroup } from "@erbium-ui/react-native/stepper";
import type {
  StepperFormGroup,
  StepperFormGroupOptions,
} from "@erbium-ui/react-native/stepper";
import {
  createFormHook,
  createFormHookContexts,
  revalidateLogic,
  useSelector,
} from "@tanstack/react-form";
import type { AnyFieldMeta, AnyFormApi } from "@tanstack/react-form";
import * as React from "react";
import Animated from "react-native-reanimated";

import { useShake } from "#lib/use-shake";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import { Checkbox } from "./checkbox";
import type { CheckboxProps } from "./checkbox";
import {
  Field as FieldRoot,
  FieldContent,
  FieldDescription,
  FieldError as FieldErrorMessage,
  FieldLabel,
} from "./field";
import type { FieldErrorProps, FieldProps } from "./field";
import { Input } from "./input";
import type { InputProps } from "./input";
import { OTPField as OTPFieldControl } from "./otp-field";
import type { OTPFieldProps } from "./otp-field";
import { PasswordInput } from "./password-input";
import type { PasswordInputProps } from "./password-input";
import { SegmentedControl, SegmentedControlItem } from "./segmented-control";
import { Switch } from "./switch";
import type { SwitchProps } from "./switch";
import { Textarea } from "./textarea";
import type { TextareaProps } from "./textarea";

/*
 * TanStack Form bound to the fields. It validates with any Standard Schema, such as an Effect
 * Schema or a Zod one, or with functions that return a message.
 *
 * - `useAppForm` defaults to `revalidateLogic()`: `onDynamic` validators run on submit, then on
 *   every change once the user has tried to submit.
 * - A field shows its errors only after it is touched. Typing, leaving and submitting all touch it.
 * - A rejected submit shakes every invalid field.
 */

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts();

/** The message of one error: a string from a function, or an issue of a Standard Schema. */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- a validator may return anything; this is where it is read.
const messageOf = (error: unknown): string[] => {
  const message =
    error instanceof Object && "message" in error ? error.message : error;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- see above.
  return typeof message === "string" ? [message] : [];
};

/** The messages a field shows: none until the user has touched it. */
const visibleMessages = (meta: AnyFieldMeta): string[] =>
  meta.isTouched ? meta.errors.flatMap(messageOf) : [];

const useFieldMeta = () => {
  const field = useFieldContext<unknown>();

  return useSelector(field.store, (state) => state.meta);
};

const useVisibleMessages = () => {
  const meta = useFieldMeta();

  return React.useMemo(() => visibleMessages(meta), [meta]);
};

/** The submissions of the form group around a field, such as one step of a multi-step form. */
const GroupSubmitContext = React.createContext({
  attempts: 0,
  submitting: false,
});

/** Shakes the field after each submit that left it invalid. */
const useShakeOnRejectedSubmit = () => {
  const field = useFieldContext<unknown>();
  const group = React.useContext(GroupSubmitContext);
  const { errors } = useFieldMeta();

  const attempts = useSelector(
    field.form.store,
    (state) => state.submissionAttempts
  );

  const submitting = useSelector(
    field.form.store,
    (state) => state.isSubmitting
  );

  // The count of finished submits: none while one runs, so a submit shakes once it settles.
  return useShake(
    submitting || group.submitting ? undefined : attempts + group.attempts,
    errors.length > 0
  );
};

/**
 * `Field` bound to the surrounding `form.AppField`. Compose any label, description and control
 * inside it: it is invalid while it shows errors, and a rejected submit shakes it.
 */
const FormField = (props: Omit<FieldProps, "invalid" | "render">) => (
  <FieldRoot
    {...props}
    invalid={useVisibleMessages().length > 0}
    render={<Animated.View style={useShakeOnRejectedSubmit()} />}
  />
);

/** `FieldError` showing the surrounding field's messages. */
const FormFieldError = (props: Omit<FieldErrorProps, "errors" | "match">) => (
  <FieldErrorMessage {...props} errors={useVisibleMessages()} />
);

interface LabelledFieldProps extends Pick<
  FieldProps,
  "className" | "orientation" | "required"
> {
  /** Help below the control. The error replaces it while the field is invalid. */
  description?: string | undefined;
  label: string;
}

const Description = ({ children }: { children: string | undefined }) =>
  children === undefined ? null : (
    <FieldDescription>{children}</FieldDescription>
  );

interface ControlFieldProps extends LabelledFieldProps {
  children: React.ReactNode;
}

/** A label, a control, its description and its error, in a column. */
const ControlField = ({
  children,
  description,
  label,
  ...props
}: ControlFieldProps) => (
  <FormField {...props}>
    <FieldLabel>{label}</FieldLabel>
    {children}
    <Description>{description}</Description>
    <FormFieldError />
  </FormField>
);

type Bound =
  | "className"
  | "defaultValue"
  | "onBlur"
  | "onValueChange"
  | "value";

/** The value and handlers of a control for text. */
const useTextControl = () => {
  const field = useFieldContext<string>();

  return {
    onBlur: () => {
      field.handleBlur();
    },
    onValueChange: (value: string) => {
      field.handleChange(value);
    },
    value: field.state.value,
  };
};

type TextFieldProps = LabelledFieldProps & Omit<InputProps, Bound>;

/** A labelled `Input` for a string. */
const TextField = ({
  className,
  description,
  label,
  orientation,
  required,
  ...props
}: TextFieldProps) => (
  <ControlField
    className={className}
    description={description}
    label={label}
    orientation={orientation}
    required={required}
  >
    <Input {...props} {...useTextControl()} />
  </ControlField>
);

type PasswordFieldProps = LabelledFieldProps & Omit<PasswordInputProps, Bound>;

/** A labelled `PasswordInput` for a string. */
const PasswordField = ({
  className,
  description,
  label,
  orientation,
  required,
  ...props
}: PasswordFieldProps) => (
  <ControlField
    className={className}
    description={description}
    label={label}
    orientation={orientation}
    required={required}
  >
    <PasswordInput {...props} {...useTextControl()} />
  </ControlField>
);

type TextareaFieldProps = LabelledFieldProps & Omit<TextareaProps, Bound>;

/** A labelled `Textarea` for a string. */
const TextareaField = ({
  className,
  description,
  label,
  orientation,
  required,
  ...props
}: TextareaFieldProps) => (
  <ControlField
    className={className}
    description={description}
    label={label}
    orientation={orientation}
    required={required}
  >
    <Textarea {...props} {...useTextControl()} />
  </ControlField>
);

interface ToggleFieldProps extends LabelledFieldProps {
  /**
   * Shows the error under the label. Off by default: a toggle that must be on is explained by its
   * label. Screen readers hear the error either way.
   */
  showError?: boolean | undefined;
}

const ToggleText = ({ description, label, showError }: ToggleFieldProps) => (
  <FieldContent>
    <FieldLabel>{label}</FieldLabel>
    <Description>{description}</Description>
    <FormFieldError
      className={showError === true ? undefined : "absolute size-px opacity-0"}
    />
  </FieldContent>
);

type ToggleControl = "checked" | "className" | "defaultChecked";

type CheckboxFieldProps = Omit<CheckboxProps, ToggleControl> & ToggleFieldProps;

/** A `Checkbox` with its label and description beside it, for a boolean. */
const CheckboxField = ({
  className,
  description,
  label,
  onCheckedChange,
  orientation = "horizontal",
  required,
  showError,
  ...props
}: CheckboxFieldProps) => {
  const field = useFieldContext<boolean>();

  return (
    <FormField
      className={className}
      orientation={orientation}
      required={required}
    >
      <Checkbox
        className="mt-0.5"
        {...props}
        checked={field.state.value}
        onCheckedChange={(checked, details) => {
          onCheckedChange?.(checked, details);

          if (!details.isCanceled) {
            field.handleChange(checked);
          }
        }}
      />
      <ToggleText
        description={description}
        label={label}
        showError={showError}
      />
    </FormField>
  );
};

type SwitchFieldProps = Omit<SwitchProps, ToggleControl> & ToggleFieldProps;

/** A `Switch` after its label and description, for a boolean. */
const SwitchField = ({
  className,
  description,
  label,
  onCheckedChange,
  orientation = "horizontal",
  required,
  showError,
  ...props
}: SwitchFieldProps) => {
  const field = useFieldContext<boolean>();

  return (
    <FormField
      className={className}
      orientation={orientation}
      required={required}
    >
      <ToggleText
        description={description}
        label={label}
        showError={showError}
      />
      <Switch
        {...props}
        checked={field.state.value}
        onCheckedChange={(checked, details) => {
          onCheckedChange?.(checked, details);

          if (!details.isCanceled) {
            field.handleChange(checked);
          }
        }}
      />
    </FormField>
  );
};

interface SegmentedFieldOption {
  disabled?: boolean | undefined;
  label: string;
  value: string;
}

interface SegmentedFieldProps extends LabelledFieldProps {
  disabled?: boolean | undefined;
  /** The segments, in order. Keep them few and short; use a Select for more. */
  options: readonly SegmentedFieldOption[];
}

/** A labelled `SegmentedControl` for a string: one of a few options, side by side. */
const SegmentedField = ({
  disabled = false,
  options,
  ...props
}: SegmentedFieldProps) => {
  const field = useFieldContext<string>();

  return (
    <ControlField {...props}>
      <SegmentedControl
        render={
          <RadioGroup
            disabled={disabled}
            onValueChange={(value) => {
              field.handleChange(value);
            }}
            value={field.state.value}
          />
        }
      >
        {options.map((option) => (
          <SegmentedControlItem
            key={option.value}
            render={
              <Radio.Root disabled={option.disabled} value={option.value} />
            }
          >
            {option.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </ControlField>
  );
};

/** `OTPField` bound to a string. Validation drives its pending and error states. */
const FormOTPField = ({
  onValueChange,
  ...props
}: Omit<OTPFieldProps, "defaultValue" | "validation" | "value">) => {
  const field = useFieldContext<string>();

  return (
    <OTPFieldControl
      {...props}
      onValueChange={(value, details) => {
        onValueChange?.(value, details);

        if (!details.isCanceled) {
          field.handleChange(value);
        }
      }}
      validation={useFieldMeta()}
      value={field.state.value}
    />
  );
};

type SubmitButtonProps = Omit<ButtonProps, "onPress" | "state">;

/**
 * A `Button` that submits the form. It shows loading while the form submits, success after a submit
 * that passed, and an error after one whose `onSubmit` failed. A submit that fails validation
 * returns to idle; the fields show why. Without `onActionError`, a failure reaches the app's error
 * reporting.
 */
const SubmitButton = ({
  disabled,
  onActionError,
  onStateChange,
  ...props
}: SubmitButtonProps) => {
  const form = useFormContext();

  const [outcome, setOutcome] = React.useState<"error" | "success" | null>(
    null
  );

  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  const submit = async () => {
    setOutcome(null);

    try {
      await form.handleSubmit();
      setOutcome(form.state.isSubmitSuccessful ? "success" : null);
    } catch (error) {
      setOutcome("error");

      if (onActionError === undefined) {
        // Outside this handler, so the app's error reporting sees it.
        setTimeout(() => {
          throw error;
        }, 0);
      } else {
        onActionError(error);
      }
    }
  };

  return (
    <Button
      {...props}
      // A shown success blocks a second submit.
      disabled={disabled === true || outcome === "success"}
      onPress={() => {
        void submit();
      }}
      onStateChange={(state) => {
        onStateChange?.(state);

        if (state === "idle") {
          setOutcome(null);
        }
      }}
      state={isSubmitting ? "loading" : (outcome ?? "idle")}
    />
  );
};

const {
  extendForm,
  useAppForm: useBaseAppForm,
  withFieldGroup,
  withForm,
} = createFormHook({
  fieldComponents: {
    CheckboxField,
    Field: FormField,
    FieldError: FormFieldError,
    OTPField: FormOTPField,
    PasswordField,
    SegmentedField,
    SwitchField,
    TextareaField,
    TextField,
  },
  fieldContext,
  formComponents: { SubmitButton },
  formContext,
});

/**
 * TanStack Form's `useAppForm` with the field components. Put a schema in `validators.onDynamic`.
 * Pass `validationLogic` to choose when it runs.
 */
const useAppForm: typeof useBaseAppForm = (options) =>
  useBaseAppForm({ validationLogic: revalidateLogic(), ...options });

interface FormProps extends BoxProps {
  form: AnyFormApi;
}

/** Stacks the fields, and gives the form to `form.SubmitButton` and your own form components. */
const Form = ({ className, form, ...props }: FormProps) => (
  <formContext.Provider value={form}>
    <Box {...props} className={cn("w-full gap-group", className)} />
  </formContext.Provider>
);

interface MultiStepFormStepProps extends BoxProps, StepperFormGroupOptions {
  /** The step's `form.FormGroup`, named after the step. */
  group: StepperFormGroup;
}

/**
 * One step of a multi-step form, inside a `Stepper`. Next submits the step's group, the step passes
 * when the group is valid, and its fields shake when it is not.
 */
const MultiStepFormStep = ({
  className,
  group,
  invalidateOnEdit,
  isEmpty,
  step,
  ...props
}: MultiStepFormStepProps) => {
  const { attempts, submitting } = useStepperFormGroup(group, {
    invalidateOnEdit,
    isEmpty,
    step,
  });

  const submit = React.useMemo(
    () => ({ attempts, submitting }),
    [attempts, submitting]
  );

  return (
    <GroupSubmitContext.Provider value={submit}>
      <Box {...props} className={cn("w-full gap-group", className)} />
    </GroupSubmitContext.Provider>
  );
};

export {
  CheckboxField,
  extendForm,
  fieldContext,
  Form,
  formContext,
  FormField,
  FormFieldError,
  FormOTPField,
  MultiStepFormStep,
  PasswordField,
  SegmentedField,
  SubmitButton,
  SwitchField,
  TextareaField,
  TextField,
  useAppForm,
  useFieldContext,
  useFormContext,
  visibleMessages,
  withFieldGroup,
  withForm,
};

export { createStepperFormFinish as createMultiStepFormFinish } from "@erbium-ui/react-native/stepper";

export type {
  FormProps,
  MultiStepFormStepProps,
  SegmentedFieldOption,
  SegmentedFieldProps,
};
