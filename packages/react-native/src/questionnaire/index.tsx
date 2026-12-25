import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextInputPartProps,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import { useControlledState } from "#internal/use-controlled-state";
import { useStableCallback } from "#internal/use-stable-callback";
import { Stepper, useStepper, useStepperSelector } from "#stepper/index";
import type {
  StepperApi,
  StepperFinish,
  StepperGuard,
  StepperLabels,
  StepperRootProps,
  StepperSnapshot,
} from "#stepper/index";

/*
 * A questionnaire is a stepper that keeps answers. The stepper owns which question is shown, which
 * ones can be reached, the marks of rejected ones and finishing.
 */

interface QuestionnaireItemDefinition {
  /** Leaves the question out of the flow and its answer out of the result. */
  disabled?: boolean | undefined;
  name: string;
  /** Whether the question cannot be skipped. */
  required?: boolean | undefined;
}

interface QuestionnaireAnswer {
  /** The values of the chosen answers. */
  choices: readonly string[];
  /** What was written in the question's input. */
  text: string;
}

/** Answers by question name. */
type QuestionnaireAnswers = Readonly<Record<string, QuestionnaireAnswer>>;

const noAnswer: QuestionnaireAnswer = { choices: [], text: "" };
const noAnswers: QuestionnaireAnswers = {};

const isAnswered = ({ choices, text }: QuestionnaireAnswer) =>
  choices.length > 0 || text.trim() !== "";

interface QuestionnaireContextValue {
  advance: () => void;
  answers: QuestionnaireAnswers;
  items: readonly QuestionnaireItemDefinition[];
  /** Takes the answer of an item whose owner controls it. */
  report: (name: string, answer: QuestionnaireAnswer) => () => void;
  setAnswer: (name: string, answer: QuestionnaireAnswer) => void;
}

const [Context, useQuestionnaire] =
  createPartContext<QuestionnaireContextValue>("Questionnaire.Root");

const labels: Partial<StepperLabels> = {
  announce: ({ count, position }) =>
    `Question ${String(position)} of ${String(count)}`,
};

/** Resuming at a question counts the enabled ones before it as answered. */
const resumeAt = (
  items: readonly QuestionnaireItemDefinition[],
  name: string | undefined
): Partial<StepperSnapshot> | undefined => {
  if (name === undefined) {
    return undefined;
  }

  const enabled = items.filter(({ disabled }) => disabled !== true);
  const index = enabled.findIndex((item) => item.name === name);

  return {
    current: name,
    resolution: Object.fromEntries(
      enabled
        .slice(0, Math.max(index, 0))
        .map((item) => [item.name, "complete" as const])
    ),
  };
};

/** Next from the last question finishes. A sent questionnaire stays open, so answers can change. */
const advanceFlow = async (stepper: StepperApi) => {
  const result = await stepper.next();

  if (result.accepted && result.to === null) {
    stepper.restore({ ...stepper.snapshot(), finished: false });
  }
};

interface QuestionnaireProviderProps extends Omit<
  QuestionnaireContextValue,
  "advance"
> {
  children?: React.ReactNode;
}

const Provider = ({
  answers,
  children,
  items,
  report,
  setAnswer,
}: QuestionnaireProviderProps) => {
  const stepper = useStepper();

  const context = React.useMemo(
    () => ({
      advance: () => {
        void advanceFlow(stepper);
      },
      answers,
      items,
      report,
      setAnswer,
    }),
    [answers, items, report, setAnswer, stepper]
  );

  return <Context.Provider value={context}>{children}</Context.Provider>;
};

interface QuestionnaireRootProps extends Omit<
  StepperRootProps,
  | "defaultSnapshot"
  | "defaultValue"
  | "leaveInvalid"
  | "navigation"
  | "onFinish"
  | "onValueChange"
  | "orientation"
  | "steps"
  | "value"
> {
  /** The answers. Controlled. */
  answers?: QuestionnaireAnswers | undefined;
  defaultAnswers?: QuestionnaireAnswers | undefined;
  /** Resumes at this question. The enabled ones before it count as answered. */
  defaultItem?: string | undefined;
  /** Checks an answered question before the questionnaire leaves it or submits from it. */
  guard?: StepperGuard | undefined;
  /** The shown question. Controlled. One the flow cannot reach is refused. */
  item?: string | undefined;
  /** The questions, in order. */
  items: readonly QuestionnaireItemDefinition[];
  onAnswersChange?: ((answers: QuestionnaireAnswers) => void) | undefined;
  onItemChange?: ((item: string) => void) | undefined;
  /**
   * Runs once the last question passes, with the answers of the enabled ones. Return `issues` by
   * question name to go back to the first that failed.
   */
  onSubmit?:
    | ((
        answers: QuestionnaireAnswers,
        context: Parameters<StepperFinish>[0]
      ) => ReturnType<StepperFinish>)
    | undefined;
}

/** Holds the questions, their answers and which one is shown. */
const Root = ({
  answers: answersProp,
  children,
  defaultAnswers = noAnswers,
  defaultItem,
  guard,
  item,
  items,
  onAnswersChange,
  onItemChange,
  onSubmit,
  ...props
}: QuestionnaireRootProps) => {
  const [answers, setAnswers] = useControlledState<
    QuestionnaireAnswers,
    "none"
  >({
    defaultValue: defaultAnswers,
    onChange: onAnswersChange,
    value: answersProp,
  });

  const reported = React.useRef(new Map<string, QuestionnaireAnswer>());

  const report = React.useCallback(
    (name: string, answer: QuestionnaireAnswer) => {
      const { current } = reported;
      current.set(name, answer);

      return () => {
        current.delete(name);
      };
    },
    []
  );

  const setAnswer = useStableCallback(
    (name: string, answer: QuestionnaireAnswer) => {
      setAnswers({ ...answers, [name]: answer }, "none");
    }
  );

  const answerOf = (name: string) =>
    reported.current.get(name) ?? answers[name] ?? noAnswer;

  const steps = React.useMemo(
    () =>
      items.map(({ disabled = false, name, required = false }) => ({
        disabled,
        id: name,
        optional: !required,
      })),
    [items]
  );

  return (
    <Stepper.Root
      labels={labels}
      {...props}
      defaultSnapshot={resumeAt(items, defaultItem)}
      guard={async (context) =>
        // An unanswered question is never left forward, whatever `guard` says.
        isAnswered(answerOf(context.step)) &&
        (guard === undefined || (await guard(context)))
      }
      onFinish={async (context) =>
        await onSubmit?.(
          Object.fromEntries(
            items.flatMap(({ disabled, name }) =>
              disabled === true ? [] : [[name, answerOf(name)]]
            )
          ),
          context
        )
      }
      onValueChange={onItemChange}
      steps={steps}
      value={item}
    >
      <Provider
        answers={answers}
        items={items}
        report={report}
        setAnswer={setAnswer}
      >
        {children}
      </Provider>
    </Stepper.Root>
  );
};

interface QuestionnaireItemState extends StateValues {
  answered: boolean;
  invalid: boolean;
  multiple: boolean;
  required: boolean;
}

interface ItemContextValue {
  answer: QuestionnaireAnswer;
  change: (answer: QuestionnaireAnswer) => void;
  state: QuestionnaireItemState;
  title: string | null;
  setTitle: (title: string | null) => void;
}

const [ItemContext, useItem] =
  createPartContext<ItemContextValue>("Questionnaire.Item");

interface QuestionnaireItemProps extends ViewPartProps<QuestionnaireItemState> {
  /** The answer, when something else owns it, such as a form's field. */
  answer?: QuestionnaireAnswer | undefined;
  /** Marks the answer as wrong. The flow does too when it refuses to leave the question. */
  invalid?: boolean | undefined;
  /** Whether several answers can be chosen. @default false */
  multiple?: boolean | undefined;
  name: string;
  onAnswerChange?: ((answer: QuestionnaireAnswer) => void) | undefined;
}

/** One question. It renders while it is the current one. */
const Item = ({
  answer: controlled,
  invalid = false,
  multiple = false,
  name,
  onAnswerChange,
  ...props
}: QuestionnaireItemProps) => {
  const { answers, items, report, setAnswer } =
    useQuestionnaire("Questionnaire.Item");

  const stepper = useStepper();
  const isCurrent = useStepperSelector((view) => view.state.current === name);

  const isRejected = useStepperSelector((view) =>
    Object.hasOwn(view.state.issues, name)
  );

  const [title, setTitle] = React.useState<string | null>(null);
  const answer = controlled ?? answers[name] ?? noAnswer;
  const answered = isAnswered(answer);
  const required = items.find((item) => item.name === name)?.required === true;

  React.useLayoutEffect(
    () => (controlled === undefined ? undefined : report(name, controlled)),
    [controlled, name, report]
  );

  // An answer clears the flow's mark, once the item has no errors of its own.
  React.useEffect(() => {
    if (isRejected && !invalid && answered) {
      stepper.clearIssues(name);
    }
  }, [answer, answered, invalid, isRejected, name, stepper]);

  const change = useStableCallback((next: QuestionnaireAnswer) => {
    onAnswerChange?.(next);

    if (controlled === undefined) {
      setAnswer(name, next);
    }
  });

  const context = React.useMemo(
    () => ({
      answer,
      change,
      setTitle,
      state: { answered, invalid: invalid || isRejected, multiple, required },
      title,
    }),
    [answer, answered, change, invalid, isRejected, multiple, required, title]
  );

  return isCurrent ? (
    <ItemContext.Provider value={context}>
      <Part as="view" props={props} state={context.state} />
    </ItemContext.Provider>
  ) : null;
};

/** The state of the surrounding `Questionnaire.Item`. */
const useQuestionnaireItem = () => useItem("useQuestionnaireItem").state;

interface QuestionnaireTitleProps extends Omit<
  TextPartProps<QuestionnaireItemState>,
  "children"
> {
  /** The question. It also names the group of answers. */
  children: string;
}

const Title = ({ children, ...props }: QuestionnaireTitleProps) => {
  const { setTitle, state } = useItem("Questionnaire.Title");

  React.useLayoutEffect(() => {
    setTitle(children);

    return () => {
      setTitle(null);
    };
  }, [children, setTitle]);

  return (
    <Part
      as="text"
      own={{ children, role: "heading" }}
      props={props}
      state={state}
    />
  );
};

type QuestionnaireTextProps = TextPartProps<QuestionnaireItemState>;

const Description = (props: QuestionnaireTextProps) => (
  <Part
    as="text"
    props={props}
    state={useItem("Questionnaire.Description").state}
  />
);

type QuestionnaireChoicesProps = ViewPartProps<QuestionnaireItemState>;

/** Holds the answers to choose from, named after the question. */
const Choices = (props: QuestionnaireChoicesProps) => {
  const { state, title } = useItem("Questionnaire.Choices");

  return (
    <Part
      as="view"
      own={{
        "aria-label": title ?? undefined,
        role: state.multiple ? "group" : "radiogroup",
      }}
      props={props}
      state={state}
    />
  );
};

interface QuestionnaireChoiceState extends StateValues {
  checked: boolean;
  disabled: boolean;
  invalid: boolean;
  multiple: boolean;
}

const [ChoiceContext, useChoice] = createPartContext<QuestionnaireChoiceState>(
  "Questionnaire.Choice"
);

interface QuestionnaireChoiceProps extends Omit<
  PressablePartProps<QuestionnaireChoiceState>,
  "disabled"
> {
  /** @default false */
  disabled?: boolean | undefined;
  value: string;
}

/** One answer: a radio, or a checkbox in an item with `multiple`. */
const Choice = ({
  disabled = false,
  value,
  ...props
}: QuestionnaireChoiceProps) => {
  const { answer, change, state: item } = useItem("Questionnaire.Choice");
  const checked = answer.choices.includes(value);
  const { invalid, multiple } = item;

  const state = React.useMemo(
    () => ({ checked, disabled, invalid, multiple }),
    [checked, disabled, invalid, multiple]
  );

  const press = () => {
    if (!multiple) {
      // One answer in all, so it takes the place of a written one.
      change({ choices: [value], text: "" });

      return;
    }

    const others = answer.choices.filter((choice) => choice !== value);
    change({ ...answer, choices: checked ? others : [...others, value] });
  };

  return (
    <ChoiceContext.Provider value={state}>
      <Part
        as="pressable"
        own={{
          "aria-checked": checked,
          disabled,
          onPress: (_event: GestureResponderEvent) => {
            press();
          },
          role: multiple ? "checkbox" : "radio",
        }}
        props={props}
        state={state}
      />
    </ChoiceContext.Provider>
  );
};

interface QuestionnaireChoiceIndicatorProps extends ViewPartProps<QuestionnaireChoiceState> {
  /** Keeps the mark mounted while the answer is not chosen. @default false */
  keepMounted?: boolean | undefined;
}

/** The mark of a chosen answer. */
const ChoiceIndicator = ({
  keepMounted = false,
  ...props
}: QuestionnaireChoiceIndicatorProps) => {
  const state = useChoice("Questionnaire.ChoiceIndicator");

  return state.checked || keepMounted ? (
    <Part as="view" props={props} state={state} />
  ) : null;
};

type QuestionnaireInputProps = Omit<
  TextInputPartProps<QuestionnaireItemState>,
  "defaultValue" | "value"
>;

/**
 * An answer in the user's own words. Give it an `aria-label`. Where one answer can be given, writing
 * one clears the chosen one. The return key moves on.
 */
const Input = (props: QuestionnaireInputProps) => {
  const { advance } = useQuestionnaire("Questionnaire.Input");
  const { answer, change, state, title } = useItem("Questionnaire.Input");

  return (
    <Part
      as="input"
      own={{
        "aria-label": title ?? undefined,
        onChangeText: (text: string) => {
          change({
            choices: state.multiple || text.trim() === "" ? answer.choices : [],
            text,
          });
        },
        onSubmitEditing: () => {
          if (isAnswered(answer)) {
            advance();
          }
        },
        value: answer.text,
      }}
      props={props}
      state={state}
    />
  );
};

/** What is wrong. It renders while the question is invalid, by default with a text of its own. */
const ErrorText = (props: QuestionnaireTextProps) => {
  const { state } = useItem("Questionnaire.Error");

  return state.invalid ? (
    <Part
      as="text"
      own={{
        accessibilityLiveRegion: "polite",
        children: state.required
          ? "Choose an answer to continue."
          : "Choose an answer or skip this question.",
      }}
      props={props}
      state={state}
    />
  ) : null;
};

interface QuestionnaireControlState extends StateValues {
  disabled: boolean;
  /** The question is the last one, where the questionnaire submits. */
  last: boolean;
  /** An answer is being checked or sent. */
  pending: boolean;
}

type QuestionnaireControlProps = Omit<
  PressablePartProps<QuestionnaireControlState>,
  "disabled"
>;

const useControl = () => {
  const last = useStepperSelector(
    ({ flow, state }) => state.current === flow.last
  );

  const pending = useStepperSelector(
    ({ state }) =>
      state.phase.type !== "idle" && state.phase.type !== "finished"
  );

  return { last, pending };
};

const Previous = (props: QuestionnaireControlProps) => {
  const stepper = useStepper();
  const control = useControl();

  const first = useStepperSelector(
    ({ flow, state }) => state.current === flow.first
  );

  const state = { ...control, disabled: first || control.pending };

  return (
    <Part
      as="pressable"
      own={{
        disabled: state.disabled,
        onPress: () => {
          void stepper.previous();
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** Leaves the question without an answer. It renders nothing on a required one. */
const Skip = (props: QuestionnaireControlProps) => {
  const { items, setAnswer } = useQuestionnaire("Questionnaire.Skip");
  const stepper = useStepper();
  const control = useControl();
  const current = useStepperSelector((view) => view.state.current);
  const state = { ...control, disabled: control.pending };

  return items.find(({ name }) => name === current)?.required ===
    true ? null : (
    <Part
      as="pressable"
      own={{
        disabled: state.disabled,
        onPress: () => {
          setAnswer(current, noAnswer);
          void stepper.skip();
        },
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** Checks the question, then moves on. On the last question it submits. */
const Next = (props: QuestionnaireControlProps) => {
  const { advance } = useQuestionnaire("Questionnaire.Next");
  const control = useControl();
  const state = { ...control, disabled: control.pending };

  return (
    <Part
      as="pressable"
      own={{
        "aria-busy": control.pending,
        disabled: state.disabled,
        onPress: advance,
        role: "button",
      }}
      props={props}
      state={state}
    />
  );
};

/** Questions shown one at a time, each checked before the next. */
const Questionnaire = {
  Choice,
  ChoiceIndicator,
  Choices,
  Description,
  Error: ErrorText,
  Input,
  Item,
  Next,
  Previous,
  Root,
  Skip,
  Title,
};

export { Questionnaire, useQuestionnaireItem };

export type {
  QuestionnaireAnswer,
  QuestionnaireAnswers,
  QuestionnaireChoiceIndicatorProps,
  QuestionnaireChoiceProps,
  QuestionnaireChoiceState,
  QuestionnaireChoicesProps,
  QuestionnaireControlProps,
  QuestionnaireControlState,
  QuestionnaireInputProps,
  QuestionnaireItemDefinition,
  QuestionnaireItemProps,
  QuestionnaireItemState,
  QuestionnaireRootProps,
  QuestionnaireTextProps,
  QuestionnaireTitleProps,
};
