import type { StepperStepId } from "@erbium/core/stepper";
import {
  createGroupGuard,
  followGroup,
  subscribeTo,
} from "@erbium/core/stepper/form";
import type { StepperFormGroup } from "@erbium/core/stepper/form";
import * as React from "react";

import { useStepper, useStepperGuard } from "./parts";

interface StepperFormGroupOptions {
  /** Reopen the step, and in linear flows the later ones, when a completed answer changes. @default true */
  invalidateOnEdit?: boolean | undefined;
  /**
   * Whether an optional step counts as untouched, so Next skips it without validating.
   * Defaults to every value being empty.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the adapter reads forms structurally, so it cannot know the group's value type.
  isEmpty?: ((value: unknown) => boolean) | undefined;
  /** The step the group belongs to. Defaults to the group's name. */
  step?: StepperStepId | undefined;
}

/**
 * Binds a TanStack `FormGroup` to its step. Next submits the group, and the step passes when the
 * group is valid. An untouched optional step is skipped. Editing a completed answer reopens the
 * step, and fixing an invalid step clears its error mark.
 */
const useStepperFormGroup = (
  group: StepperFormGroup,
  {
    invalidateOnEdit = true,
    isEmpty,
    step: stepProp,
  }: StepperFormGroupOptions = {}
) => {
  const step = stepProp ?? group.name;
  const store = useStepper();

  useStepperGuard(step, createGroupGuard(store, step, group, { isEmpty }));

  React.useEffect(
    () => followGroup(store, step, group, invalidateOnEdit),
    [group, invalidateOnEdit, step, store]
  );

  const subscribe = React.useCallback(
    (listener: () => void) => subscribeTo(group, listener),
    [group]
  );

  /** How often Next submitted the group, so its fields can replay a rejected-submit effect. */
  const attempts = React.useSyncExternalStore(
    subscribe,
    () => group.state.meta.submissionAttempts ?? 0
  );

  const submitting = React.useSyncExternalStore(
    subscribe,
    () => group.state.meta.isSubmitting === true
  );

  return { attempts, submitting };
};

export { useStepperFormGroup };

export type { StepperFormGroupOptions };
