import {
  Questionnaire as QuestionnairePrimitive,
  useQuestionnaireItem,
} from "@erbium-ui/react-native/questionnaire";
import type {
  QuestionnaireAnswer,
  QuestionnaireChoiceProps as QuestionnaireChoicePrimitiveProps,
  QuestionnaireChoicesProps,
  QuestionnaireControlProps,
  QuestionnaireInputProps as QuestionnaireInputPrimitiveProps,
  QuestionnaireItemProps as QuestionnaireItemPrimitiveProps,
  QuestionnaireRootProps,
  QuestionnaireTextProps,
  QuestionnaireTitleProps,
} from "@erbium-ui/react-native/questionnaire";
import {
  createStepperFormFinish,
  useStepperSelector,
} from "@erbium-ui/react-native/stepper";
import { revalidateLogic } from "@tanstack/react-form";
import type { AnyFormApi } from "@tanstack/react-form";
import * as React from "react";
import { Pressable } from "react-native";
import Animated from "react-native-reanimated";

import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { useShake } from "#lib/use-shake";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";
import { Button } from "./button";
import type { ButtonProps } from "./button";
import {
  extendForm,
  formContext,
  useFieldContext,
  visibleMessages,
} from "./form";
import { Icon } from "./icon";
import { Input } from "./input";
import type { InputProps } from "./input";
import { StepperDots } from "./stepper";
import type { StepperDotsProps } from "./stepper";
import { Text } from "./text";
import type { TextProps } from "./text";

/* A questionnaire is a `Stepper` whose steps are questions. */

type QuestionnaireProps = Styled<QuestionnaireRootProps>;

/** Questions shown one at a time. Next checks the shown one, and shakes its answers if it refuses. */
const Questionnaire = ({ className, ...props }: QuestionnaireProps) => (
  <QuestionnairePrimitive.Root
    {...props}
    className={cn("w-full gap-group", className)}
  />
);

const questionNumber: StepperDotsProps["label"] = (_step, position) =>
  `Question ${String(position)}`;

/** The questions as dots. One the user can reach is a button that moves to it. */
const QuestionnaireStepIndicator = ({
  className,
  ...props
}: Omit<StepperDotsProps, "label">) => (
  <StepperDots
    aria-label="Questions"
    {...props}
    className={cn("self-start", className)}
    label={questionNumber}
  />
);

type QuestionnaireItemProps = Styled<QuestionnaireItemPrimitiveProps>;

const QuestionnaireItem = ({ className, ...props }: QuestionnaireItemProps) => (
  <QuestionnairePrimitive.Item
    render={<Animated.View entering={motion.revealIn} />}
    {...props}
    className={cn("w-full gap-related", className)}
  />
);

interface QuestionnaireStyledTitleProps extends Omit<
  Styled<QuestionnaireTitleProps>,
  "children"
> {
  children: string;
}

/** The question. A required one ends with the mark of a required field. */
const QuestionnaireTitle = ({
  children,
  className,
  ...props
}: QuestionnaireStyledTitleProps) => {
  const { required } = useQuestionnaireItem();

  return (
    <Box className="flex-row gap-joined">
      <QuestionnairePrimitive.Title
        {...props}
        className={cn("shrink text-subtitle text-foreground", className)}
      >
        {children}
      </QuestionnairePrimitive.Title>
      {required ? (
        <Text aria-hidden className="text-error">
          *
        </Text>
      ) : null}
    </Box>
  );
};

const QuestionnaireDescription = ({
  className,
  ...props
}: Styled<QuestionnaireTextProps>) => (
  <QuestionnairePrimitive.Description
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

/** The answers. They shake each time the questionnaire refuses to leave the question. */
const QuestionnaireChoices = ({
  className,
  ...props
}: Styled<QuestionnaireChoicesProps>) => {
  const issues = useStepperSelector(({ state }) => state.issues[state.current]);

  return (
    <QuestionnairePrimitive.Choices
      render={<Animated.View style={useShake(issues)} />}
      {...props}
      className={cn("mt-1 w-full gap-related", className)}
    />
  );
};

/** Draws a radio or a checkbox. The whole card is the control. */
const ChoiceMark = ({
  checked,
  multiple,
}: {
  checked: boolean;
  multiple: boolean;
}) => (
  <Box
    className={cn(
      "mt-0.5 size-choice shrink-0 items-center justify-center",
      multiple ? "rounded-sm" : "rounded-full",
      checked ? "surface-fill-selection" : "surface-control"
    )}
  >
    <QuestionnairePrimitive.ChoiceIndicator
      className={
        multiple ? undefined : "size-1.5 rounded-full bg-selection-foreground"
      }
      render={
        <Animated.View entering={motion.markIn} exiting={motion.markOut} />
      }
    >
      {multiple ? (
        <Icon className="size-3 text-selection-foreground" name="check" />
      ) : null}
    </QuestionnairePrimitive.ChoiceIndicator>
  </Box>
);

type QuestionnaireChoiceProps = Styled<QuestionnaireChoicePrimitiveProps> & {
  children?: React.ReactNode;
};

/** One answer, as a card with a radio, or a checkbox in an item with `multiple`. */
const QuestionnaireChoice = ({
  children,
  className,
  ...props
}: QuestionnaireChoiceProps) => (
  <QuestionnairePrimitive.Choice
    {...props}
    className={({ checked, invalid }) =>
      cn(
        "w-full flex-row items-start gap-related rounded-lg surface-frame p-panel-sm active:opacity-70 data-disabled:opacity-50",
        checked && "bg-accent-selected",
        invalid && "outline-1 -outline-offset-1 outline-error",
        className
      )
    }
    render={(own, { checked, multiple }) => (
      <Pressable {...own}>
        <ChoiceMark checked={checked} multiple={multiple} />
        <Box className="shrink grow gap-joined text-control">{children}</Box>
      </Pressable>
    )}
  />
);

const QuestionnaireChoiceDescription = ({ className, ...props }: TextProps) => (
  <Text
    {...props}
    className={cn("text-caption text-muted-foreground", className)}
  />
);

type QuestionnaireInputProps = Omit<
  InputProps,
  "defaultValue" | "invalid" | "value"
> &
  Pick<QuestionnaireInputPrimitiveProps, "aria-label">;

/** An answer in the user's own words. Name it with `aria-label`; a placeholder is not a name. */
const QuestionnaireInput = (props: QuestionnaireInputProps) => (
  <QuestionnairePrimitive.Input
    render={(own, { invalid }) => (
      <Input returnKeyType="next" {...own} {...props} invalid={invalid} />
    )}
  />
);

/** What is wrong with the answer. Without children it has a text of its own. */
const QuestionnaireError = ({
  className,
  ...props
}: Styled<QuestionnaireTextProps>) => (
  <QuestionnairePrimitive.Error
    render={<Animated.Text entering={motion.revealIn} />}
    {...props}
    className={cn("text-caption text-error", className)}
  />
);

/** The row of Previous, Skip and Next. */
const QuestionnaireActions = ({ className, ...props }: BoxProps) => (
  <Box
    {...props}
    className={cn(
      "w-full flex-row items-center justify-end gap-related",
      className
    )}
  />
);

type QuestionnaireButtonProps = Styled<QuestionnaireControlProps> &
  Pick<ButtonProps, "size" | "variant">;

const QuestionnairePrevious = ({
  children = "Previous",
  className,
  size,
  variant = "outline",
  ...props
}: QuestionnaireButtonProps) => (
  <QuestionnairePrimitive.Previous
    {...props}
    render={(own) => (
      <Button
        {...own}
        className={cn("me-auto", className)}
        size={size}
        variant={variant}
      >
        {children}
      </Button>
    )}
  />
);

/** Leaves the question without an answer. It renders nothing on a required one. */
const QuestionnaireSkip = ({
  children = "Skip",
  className,
  size,
  variant = "outline",
  ...props
}: QuestionnaireButtonProps) => (
  <QuestionnairePrimitive.Skip
    {...props}
    render={(own) => (
      <Button {...own} className={className} size={size} variant={variant}>
        {children}
      </Button>
    )}
  />
);

interface QuestionnaireNextProps extends QuestionnaireButtonProps {
  /** The label on the last question, where Next submits. @default "Submit" */
  submitLabel?: React.ReactNode;
}

/** Next, or Submit on the last question. A spinner takes the label's place while it waits. */
const QuestionnaireNext = ({
  children = "Next",
  className,
  size,
  submitLabel = "Submit",
  variant,
  ...props
}: QuestionnaireNextProps) => (
  <QuestionnairePrimitive.Next
    {...props}
    render={(own, { last, pending }) => (
      <Button
        {...own}
        className={className}
        disabled={false}
        size={size}
        state={pending ? "loading" : "idle"}
        variant={variant}
      >
        {last ? submitLabel : children}
      </Button>
    )}
  />
);

/*
 * Answers owned by TanStack Form. Each `form.AppField` wraps one item. A string field holds the one
 * answer, chosen or written; an array of strings holds those of an item with `multiple`.
 */

const useFieldMessages = () => visibleMessages(useFieldContext().state.meta);

const isList = (
  value: string | readonly string[]
): value is readonly string[] => Array.isArray(value);

/** `QuestionnaireItem` whose answer is the field's value. */
const QuestionnaireFieldItem = (
  props: Omit<
    QuestionnaireItemProps,
    "answer" | "invalid" | "multiple" | "name" | "onAnswerChange"
  >
) => {
  const field = useFieldContext<string | readonly string[]>();
  const { value } = field.state;
  // The field cannot tell a written answer from a chosen one, so the last written one is kept.
  const [text, setText] = React.useState("");
  const isInvalid = useFieldMessages().length > 0;

  const answer = React.useMemo((): QuestionnaireAnswer => {
    const values = (isList(value) ? value : [value]).filter(
      (item) => item !== ""
    );

    return {
      choices: values.filter((item) => item !== text),
      text: values.includes(text) ? text : "",
    };
  }, [text, value]);

  return (
    <QuestionnaireItem
      {...props}
      answer={answer}
      invalid={isInvalid}
      multiple={isList(value)}
      name={field.name}
      onAnswerChange={(next) => {
        setText(next.text);

        const values =
          next.text === "" ? next.choices : [...next.choices, next.text];

        field.handleChange(isList(value) ? values : (values[0] ?? ""));

        // Its own answer replaces an error it got before the user reached it.
        if (field.state.meta.errors.length > 0) {
          void field.validate("submit");
        }
      }}
    />
  );
};

/** `QuestionnaireError` showing the field's messages, or its own text when there are none. */
const QuestionnaireFieldError = (
  props: Omit<Styled<QuestionnaireTextProps>, "children">
) => {
  const messages = useFieldMessages();

  return (
    <QuestionnaireError {...props}>
      {messages.length > 0 ? messages.join(" ") : undefined}
    </QuestionnaireError>
  );
};

interface QuestionnaireFormProps extends Omit<
  QuestionnaireProps,
  "answers" | "defaultAnswers" | "guard" | "onAnswersChange" | "onSubmit"
> {
  form: AnyFormApi;
}

/**
 * `Questionnaire` whose answers TanStack Form owns. Each answer is checked by its field's validators
 * before the next question, and the last one submits the form. A rejected submit returns to the
 * first question with an error.
 */
const QuestionnaireForm = ({ form, ...props }: QuestionnaireFormProps) => {
  const finish = React.useMemo(() => createStepperFormFinish(form), [form]);

  return (
    <formContext.Provider value={form}>
      <Questionnaire
        {...props}
        guard={async ({ step }) => {
          form.setFieldMeta(step, (meta) => ({ ...meta, isTouched: true }));
          await form.validateField(step, "submit");

          return (form.getFieldMeta(step)?.errors.length ?? 0) === 0;
        }}
        onSubmit={async (_answers, context) => await finish(context)}
      />
    </formContext.Provider>
  );
};

const { useAppForm: useBaseQuestionnaireForm } = extendForm({
  fieldComponents: {
    QuestionnaireError: QuestionnaireFieldError,
    QuestionnaireItem: QuestionnaireFieldItem,
  },
});

/** `useAppForm` with `field.QuestionnaireItem` and `field.QuestionnaireError`. */
const useQuestionnaireForm: typeof useBaseQuestionnaireForm = (options) =>
  useBaseQuestionnaireForm({ validationLogic: revalidateLogic(), ...options });

export {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoiceDescription,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireFieldError,
  QuestionnaireFieldItem,
  QuestionnaireForm,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireSkip,
  QuestionnaireStepIndicator,
  QuestionnaireTitle,
  useQuestionnaireForm,
};

export type { QuestionnaireFormProps, QuestionnaireProps };

export type {
  QuestionnaireAnswer,
  QuestionnaireAnswers,
  QuestionnaireItemDefinition,
} from "@erbium-ui/react-native/questionnaire";
