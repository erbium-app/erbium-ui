/*
 * What the parts of a stepper show, read from the flow. Without React, so the web and React Native
 * draw the same states.
 */
import {
  getGoToBlock,
  getNextBlock,
  getPreviousBlock,
  getSkipBlock,
  getStepResolution,
  getStepStatus,
  isPending,
} from "./index";
import type {
  StepperRejectReason,
  StepperResolution,
  StepperStepId,
  StepperStepStatus,
} from "./index";
import type { StepperView } from "./store";

type StepperOrientation = "horizontal" | "vertical";

/** Words the parts speak to assistive technology. Override them to translate. */
interface StepperLabels {
  complete: string;
  skipped: string;
  invalid: string;
  optional: string;
  /** What the announcer says when the step changes. */
  announce: (info: {
    position: number;
    count: number;
    value: StepperStepId;
  }) => string;
}

const DEFAULT_LABELS: StepperLabels = {
  announce: ({ count, position }) => `Step ${position} of ${count}`,
  complete: "completed",
  invalid: "has errors",
  optional: "optional",
  skipped: "skipped",
};

/** Whether two part states hold the same values, so a part skips a re-render. */
const shallowEqual = <T extends object>(a: T, b: T) => {
  const next = new Map(Object.entries(b));

  return Object.entries(a).every(([key, value]) =>
    Object.is(value, next.get(key))
  );
};

// oxlint-disable-next-line typescript/consistent-type-definitions -- a part's state needs the index signature that only an alias has.
type StepperItemState = {
  value: StepperStepId;
  /** Position among the enabled steps, from 1. 0 for a disabled step. */
  position: number;
  /** Where the user is: `current` hides whether the step was already completed. */
  status: StepperStepStatus;
  /**
   * What the user has done with the step, even while it is current. `null` until it is complete or
   * skipped. Connectors fill from it.
   */
  resolution: StepperResolution | null;
  optional: boolean;
  disabled: boolean;
  invalid: boolean;
  review: boolean;
  /** The trigger can start a move to this step now. */
  reachable: boolean;
  /** The running guard is checking this step. */
  pending: boolean;
  orientation: StepperOrientation;
};

/** The state of step `id`, as a part shows it. */
const itemStateOf = (
  view: StepperView,
  value: StepperStepId,
  orientation: StepperOrientation
): StepperItemState => {
  const { flow, state } = view;
  const step = flow.steps.find((candidate) => candidate.id === value);
  const block: StepperRejectReason | null = getGoToBlock(flow, state, value);
  const position = flow.position.get(value);

  return {
    orientation,
    value,
    disabled: step === undefined || step.disabled === true,
    invalid: Object.hasOwn(state.issues, value),
    optional: step?.optional === true,
    pending: state.phase.type === "guarding" && state.phase.from === value,
    position: position === undefined ? 0 : position + 1,
    reachable: block === null || block === "same",
    resolution: getStepResolution(state, value),
    review: flow.review === value,
    status: getStepStatus(state, value),
  };
};

/** What the trigger's name adds. A step the user returned to still says what was done with it. */
const describeStepStatus = (item: StepperItemState, labels: StepperLabels) =>
  [
    item.resolution === "complete" ? labels.complete : null,
    item.resolution === "skipped" ? labels.skipped : null,
    item.invalid ? labels.invalid : null,
    item.optional ? labels.optional : null,
  ]
    .filter((text) => text !== null)
    .join(", ");

// oxlint-disable-next-line typescript/consistent-type-definitions -- a part's state needs the index signature that only an alias has.
type StepperPanelState = {
  value: StepperStepId;
  status: StepperStepStatus;
  invalid: boolean;
  /** The panel's step is current. */
  active: boolean;
};

/** The state of the panel of step `value`. */
const panelStateOf = (
  { state }: StepperView,
  value: StepperStepId
): StepperPanelState => ({
  active: state.current === value,
  invalid: Object.hasOwn(state.issues, value),
  status: getStepStatus(state, value),
  value,
});

// oxlint-disable-next-line typescript/consistent-type-definitions -- a part's state needs the index signature that only an alias has.
type StepperControlState = {
  /** The control cannot act now. */
  disabled: boolean;
  /** A guard or `onFinish` is running. */
  pending: boolean;
  /** Why the control cannot act, or `null`. */
  blocked: StepperRejectReason | null;
};

type StepperNextState = StepperControlState & {
  /** Next finishes the flow from here. */
  finishes: boolean;
  /** The current step is the review. */
  review: boolean;
};

const controlStateOf = (
  view: StepperView,
  blocked: StepperRejectReason | null
) => ({
  blocked,
  disabled: blocked !== null,
  pending: isPending(view.state),
});

const previousStateOf = (view: StepperView): StepperControlState =>
  controlStateOf(view, getPreviousBlock(view.flow, view.state));

const nextStateOf = (view: StepperView): StepperNextState => ({
  ...controlStateOf(view, getNextBlock(view.flow, view.state)),
  finishes: view.state.current === view.flow.last,
  review: view.state.current === view.flow.review,
});

const skipStateOf = (view: StepperView): StepperControlState =>
  controlStateOf(view, getSkipBlock(view.flow, view.state));

/** What a screen reader hears after a move to step `value`. */
const announceStep = (
  { flow }: StepperView,
  value: StepperStepId,
  labels: StepperLabels
) =>
  labels.announce({
    value,
    count: flow.enabled.length,
    position: (flow.position.get(value) ?? 0) + 1,
  });

export {
  announceStep,
  DEFAULT_LABELS,
  describeStepStatus,
  itemStateOf,
  nextStateOf,
  panelStateOf,
  previousStateOf,
  shallowEqual,
  skipStateOf,
};

export type {
  StepperControlState,
  StepperItemState,
  StepperLabels,
  StepperNextState,
  StepperOrientation,
  StepperPanelState,
};
