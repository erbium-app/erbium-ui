import { createFlow, isPending } from "@erbium/core/stepper";
import type {
  StepperLeaveInvalid,
  StepperNavigation,
  StepperSnapshot,
  StepperStep,
  StepperStepId,
} from "@erbium/core/stepper";
import { createStepperStore } from "@erbium/core/stepper/store";
import type {
  StepperChangeDetails,
  StepperFinish,
  StepperGuard,
  StepperStore,
  StepperView,
} from "@erbium/core/stepper/store";
import {
  announceStep,
  DEFAULT_LABELS,
  describeStepStatus,
  itemStateOf,
  nextStateOf,
  panelStateOf,
  previousStateOf,
  shallowEqual,
  skipStateOf,
} from "@erbium/core/stepper/view";
import type {
  StepperControlState,
  StepperItemState,
  StepperLabels,
  StepperNextState,
  StepperOrientation,
  StepperPanelState,
} from "@erbium/core/stepper/view";
import * as React from "react";
import { AccessibilityInfo } from "react-native";

import { createPartContext } from "#internal/context";
import { Part } from "#internal/part";
import type {
  PressablePartProps,
  StateValues,
  TextPartProps,
  ViewPartProps,
} from "#internal/part";
import { useStableCallback } from "#internal/use-stable-callback";

interface StepperContextValue {
  labels: StepperLabels;
  orientation: StepperOrientation;
  store: StepperStore;
}

const [Context, useStepperContext] =
  createPartContext<StepperContextValue>("Stepper.Root");

const [ItemContext, useItem] =
  createPartContext<StepperItemState>("Stepper.Item");

/** Subscribes to a slice of the flow. Re-renders only when `isEqual` says the slice changed. */
const useStoreSelector = <T,>(
  store: StepperStore,
  selector: (view: StepperView) => T,
  isEqual: (a: T, b: T) => boolean = Object.is
): T => {
  const cache = React.useRef<{ value: T; view: StepperView } | null>(null);

  return React.useSyncExternalStore(store.subscribe, () => {
    const view = store.get();
    const cached = cache.current;

    if (cached?.view === view) {
      return cached.value;
    }

    const next = selector(view);

    const value =
      cached !== null && isEqual(cached.value, next) ? cached.value : next;

    cache.current = { value, view };

    return value;
  });
};

/** Reads a slice of the surrounding stepper. */
const useStepperSelector = <T,>(
  selector: (view: StepperView) => T,
  isEqual?: (a: T, b: T) => boolean
): T =>
  useStoreSelector(
    useStepperContext("useStepperSelector").store,
    selector,
    isEqual
  );

type StepperApi = Omit<
  StepperStore,
  "registerGuard" | "setCallbacks" | "setFlow" | "subscribe" | "sync"
>;

/** The actions of the surrounding stepper. Reading it never re-renders. */
const useStepper = (): StepperApi => useStepperContext("useStepper").store;

/**
 * Checks step `id` before the user moves on or finishes from it, in place of the root's `guard`.
 * The latest function always runs.
 */
const useStepperGuard = (id: StepperStepId, guard: StepperGuard) => {
  const { store } = useStepperContext("useStepperGuard");
  const check = useStableCallback(guard);

  React.useLayoutEffect(
    () => store.registerGuard(id, check),
    [check, id, store]
  );
};

interface StepperRootState extends StateValues {
  finished: boolean;
  navigation: StepperNavigation;
  orientation: StepperOrientation;
  /** A guard or `onFinish` is running. */
  pending: boolean;
  value: StepperStepId;
}

interface StepperRootProps extends ViewPartProps<StepperRootState> {
  /** Resumes a saved flow, from `snapshot()`. */
  defaultSnapshot?: Partial<StepperSnapshot> | undefined;
  /** By default the first enabled step. */
  defaultValue?: StepperStepId | undefined;
  /** Checks the current step before moving on or finishing, for steps without their own. */
  guard?: StepperGuard | undefined;
  labels?: Partial<StepperLabels> | undefined;
  /** Free navigation only: whether a step whose guard failed can be left. @default "block" */
  leaveInvalid?: StepperLeaveInvalid | undefined;
  /** @default "linear" */
  navigation?: StepperNavigation | undefined;
  /** Runs after the last step's check passes. Report issues by step to send the user back. */
  onFinish?: StepperFinish | undefined;
  /** Runs whenever the current step changes, also when the flow moves it on its own. */
  onValueChange?:
    | ((value: StepperStepId, details: StepperChangeDetails) => void)
    | undefined;
  /** @default "horizontal" */
  orientation?: StepperOrientation | undefined;
  /** The steps, in order. A step keeps its status when others move. */
  steps: readonly StepperStep[];
  /** The current step. One the flow cannot reach is refused through `onValueChange`. */
  value?: StepperStepId | undefined;
}

/** Holds the flow, and tells screen readers about each new step. */
const Root = ({
  defaultSnapshot,
  defaultValue,
  guard,
  labels: labelsProp,
  leaveInvalid = "block",
  navigation = "linear",
  onFinish,
  onValueChange,
  orientation = "horizontal",
  steps,
  value,
  ...props
}: StepperRootProps) => {
  const flow = React.useMemo(
    () => createFlow(steps, { leaveInvalid, navigation }),
    [leaveInvalid, navigation, steps]
  );

  // oxlint-disable-next-line react/hook-use-state -- the store is created once and changes through its own actions.
  const [store] = React.useState(() =>
    createStepperStore(flow, {
      ...defaultSnapshot,
      current: value ?? defaultValue ?? defaultSnapshot?.current ?? flow.first,
    })
  );

  const labels = React.useMemo(
    () => ({ ...DEFAULT_LABELS, ...labelsProp }),
    [labelsProp]
  );

  // Before the steps, so a change they cause reaches the current `onValueChange`.
  React.useLayoutEffect(() => {
    store.setCallbacks({
      ...(guard === undefined ? null : { guard }),
      ...(onFinish === undefined ? null : { onFinish }),
      onValueChange: (next, details) => {
        AccessibilityInfo.announceForAccessibility(
          announceStep(store.get(), next, labels)
        );
        onValueChange?.(next, details);
      },
    });
  });

  React.useLayoutEffect(() => {
    store.setFlow(flow);
  }, [flow, store]);

  const state = useStoreSelector(
    store,
    (view): StepperRootState => ({
      finished: view.state.phase.type === "finished",
      navigation,
      orientation,
      pending: isPending(view.state),
      value: view.state.current,
    }),
    shallowEqual
  );

  /* A controlled value applies whenever it or the flow's step changes, so a parent that keeps its
     value refuses a move. One the flow cannot reach is answered once, with the real step. */
  const refused = React.useRef<StepperStepId | null>(null);

  const report = useStableCallback((from: StepperStepId) => {
    onValueChange?.(store.get().state.current, { from, reason: "unreachable" });
  });

  React.useLayoutEffect(() => {
    if (value === undefined || value === state.value || store.sync(value)) {
      refused.current = null;
    } else if (refused.current !== value) {
      refused.current = value;
      report(value);
    }
  }, [report, state.value, store, value]);

  // Unmounting cancels a running move, so its action settles and its signal aborts.
  React.useEffect(() => store.cancel, [store]);

  const context = React.useMemo(
    () => ({ labels, orientation, store }),
    [labels, orientation, store]
  );

  return (
    <Context.Provider value={context}>
      <Part as="view" props={props} state={state} />
    </Context.Provider>
  );
};

interface StepperListState extends StateValues {
  orientation: StepperOrientation;
}

type StepperListProps = ViewPartProps<StepperListState>;

/** The steps. Give it an `aria-label`. */
const List = (props: StepperListProps) => (
  <Part
    as="view"
    own={{ role: "list" }}
    props={props}
    state={{ orientation: useStepperContext("Stepper.List").orientation }}
  />
);

interface StepperItemProps extends ViewPartProps<StepperItemState> {
  /** The step's id. */
  value: StepperStepId;
}

/** One step in the list. Its parts read its state. */
const Item = ({ value, ...props }: StepperItemProps) => {
  const { orientation, store } = useStepperContext("Stepper.Item");

  const state = useStoreSelector(
    store,
    (view) => itemStateOf(view, value, orientation),
    shallowEqual
  );

  return (
    <ItemContext.Provider value={state}>
      <Part as="view" own={{ role: "listitem" }} props={props} state={state} />
    </ItemContext.Provider>
  );
};

/** The state of the surrounding `Stepper.Item`. */
const useStepperItem = () => useItem("useStepperItem");

type StepperTriggerProps = Omit<
  PressablePartProps<StepperItemState>,
  "disabled"
>;

/** Moves to its step. Screen readers hear the status after its name. */
const Trigger = (props: StepperTriggerProps) => {
  const { labels, store } = useStepperContext("Stepper.Trigger");
  const item = useItem("Stepper.Trigger");
  const isCurrent = item.status === "current";
  const status = describeStepStatus(item, labels);

  return (
    <Part
      as="pressable"
      own={{
        "aria-disabled": !item.reachable,
        "aria-selected": isCurrent,
        accessibilityValue: status === "" ? undefined : { text: status },
        disabled: !item.reachable || isCurrent,
        onPress: () => {
          void store.goTo(item.value);
        },
        role: "button",
      }}
      props={props}
      state={item}
    />
  );
};

type StepperIndicatorProps = ViewPartProps<StepperItemState>;

/** The step's mark. Screen readers skip it: the trigger says the same. */
const Indicator = (props: StepperIndicatorProps) => (
  <Part
    as="view"
    own={{
      "aria-hidden": true,
      importantForAccessibility: "no-hide-descendants",
    }}
    props={props}
    state={useItem("Stepper.Indicator")}
  />
);

type StepperTextProps = TextPartProps<StepperItemState>;

const Title = (props: StepperTextProps) => (
  <Part as="text" props={props} state={useItem("Stepper.Title")} />
);

const Description = (props: StepperTextProps) => (
  <Part as="text" props={props} state={useItem("Stepper.Description")} />
);

type StepperSeparatorProps = ViewPartProps<StepperItemState>;

/** The line after a step. Fill it from `resolution`, which a step keeps when it is reopened. */
const Separator = (props: StepperSeparatorProps) => (
  <Part
    as="view"
    own={{ "aria-hidden": true }}
    props={props}
    state={useItem("Stepper.Separator")}
  />
);

interface StepperPanelProps extends ViewPartProps<StepperPanelState> {
  /** Keeps the panel mounted but hidden while its step is not current. @default false */
  keepMounted?: boolean | undefined;
  /** The step this panel belongs to. */
  value: StepperStepId;
}

/** The content of one step. */
const Panel = ({ keepMounted = false, value, ...props }: StepperPanelProps) => {
  const { store } = useStepperContext("Stepper.Panel");

  const state = useStoreSelector(
    store,
    (view) => panelStateOf(view, value),
    shallowEqual
  );

  return state.active || keepMounted ? (
    <Part
      as="view"
      own={{ style: state.active ? undefined : { display: "none" } }}
      props={props}
      state={state}
    />
  ) : null;
};

type StepperControlProps = Omit<
  PressablePartProps<StepperControlState>,
  "disabled"
>;

const controlProps = (
  state: StepperControlState,
  act: StepperStore["next"]
) => ({
  "aria-busy": state.pending,
  disabled: state.disabled,
  onPress: () => {
    void act();
  },
  role: "button",
});

/** Moves to the previous step without checking. */
const Previous = (props: StepperControlProps) => {
  const { store } = useStepperContext("Stepper.Previous");
  const state = useStoreSelector(store, previousStateOf, shallowEqual);

  return (
    <Part
      as="pressable"
      own={controlProps(state, store.previous)}
      props={props}
      state={state}
    />
  );
};

type StepperNextProps = Omit<PressablePartProps<StepperNextState>, "disabled">;

/** Checks the current step, then moves on. On the last step it finishes the flow. */
const Next = (props: StepperNextProps) => {
  const { store } = useStepperContext("Stepper.Next");
  const state = useStoreSelector(store, nextStateOf, shallowEqual);

  return (
    <Part
      as="pressable"
      own={controlProps(state, store.next)}
      props={props}
      state={state}
    />
  );
};

/** Skips an optional step without checking it. Renders nothing on a required step. */
const Skip = (props: StepperControlProps) => {
  const { store } = useStepperContext("Stepper.Skip");
  const state = useStoreSelector(store, skipStateOf, shallowEqual);

  return state.blocked === "required" ? null : (
    <Part
      as="pressable"
      own={controlProps(state, store.skip)}
      props={props}
      state={state}
    />
  );
};

/** A flow of steps that checks each one before the next. */
const Stepper = {
  Description,
  Indicator,
  Item,
  List,
  Next,
  Panel,
  Previous,
  Root,
  Separator,
  Skip,
  Title,
  Trigger,
};

export {
  Stepper,
  useStepper,
  useStepperGuard,
  useStepperItem,
  useStepperSelector,
};

export type {
  StepperApi,
  StepperControlProps,
  StepperIndicatorProps,
  StepperItemProps,
  StepperListProps,
  StepperListState,
  StepperNextProps,
  StepperPanelProps,
  StepperRootProps,
  StepperRootState,
  StepperSeparatorProps,
  StepperTextProps,
  StepperTriggerProps,
};

export type {
  StepperControlState,
  StepperItemState,
  StepperLabels,
  StepperNextState,
  StepperOrientation,
  StepperPanelState,
} from "@erbium/core/stepper/view";

export type {
  StepperChangeDetails,
  StepperFinish,
  StepperFinishFailure,
  StepperFinishResult,
  StepperGuard,
  StepperGuardContext,
  StepperGuardVerdict,
  StepperView,
} from "@erbium/core/stepper/store";

export * from "@erbium/core/stepper";
