import type { StepperStepId } from "@erbium/core/stepper";
import {
  createGroupGuard,
  followGroup,
  subscribeTo,
} from "@erbium/core/stepper/form";
import type { StepperFormGroup } from "@erbium/core/stepper/form";
import * as React from "react";

import { useStepperGuard, useStepperInternals } from "./parts";

/* Binds a step to a TanStack `FormGroup`. What needs no React is in `@erbium/core/stepper/form`. */

const focusFirstInvalid = (form: HTMLFormElement) => {
  form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
};

interface StepperFormGroupOptions {
  /** The step the group belongs to. Defaults to the group's name. */
  step?: StepperStepId;
  /**
   * Whether an optional step counts as untouched, so Next skips it without validating.
   * Defaults to every value being empty.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the adapter reads forms structurally, so it cannot know the group's value type.
  isEmpty?: (value: unknown) => boolean;
  /** Reopen the step, and in linear flows the later ones, when a completed answer changes. @default true */
  invalidateOnEdit?: boolean;
  /**
   * What to focus when the step is invalid. Defaults to the first `aria-invalid` field in the
   * step's form. `false` leaves focus where it is.
   */
  focusInvalid?: false | ((form: HTMLFormElement) => void);
}

/**
 * Binds a TanStack `FormGroup` to its step. Next submits the group, and the step passes when the
 * group is valid. An untouched optional step is skipped. Editing a completed answer reopens the
 * step, and fixing an invalid step clears its error mark. Spread `formProps` on the step's
 * `<form>`, so Enter takes the same path as Next.
 */
const useStepperFormGroup = (
  group: StepperFormGroup,
  {
    step: stepOption,
    isEmpty,
    invalidateOnEdit = true,
    focusInvalid = focusFirstInvalid,
  }: StepperFormGroupOptions = {}
) => {
  const step = stepOption ?? group.name;
  const { store } = useStepperInternals("useStepperFormGroup");
  const formRef = React.useRef<HTMLFormElement>(null);

  const onInvalid = () => {
    const form = formRef.current;

    if (focusInvalid !== false && form !== null) {
      // Errors render after this tick, so the invalid fields are marked next frame.
      requestAnimationFrame(() => {
        focusInvalid(form);
      });
    }
  };

  useStepperGuard(
    step,
    async (context) =>
      await createGroupGuard(store, step, group, { isEmpty, onInvalid })(
        context
      )
  );

  React.useEffect(
    () => followGroup(store, step, group, invalidateOnEdit),
    [group, invalidateOnEdit, step, store]
  );

  const subscribe = React.useCallback(
    (listener: () => void) => subscribeTo(group, listener),
    [group]
  );

  // Each Next submits the group, so its fields can replay a rejected-submit effect.
  const readAttempts = () => group.state.meta.submissionAttempts ?? 0;
  const readSubmitting = () => group.state.meta.isSubmitting === true;

  const attempts = React.useSyncExternalStore(
    subscribe,
    readAttempts,
    readAttempts
  );

  const submitting = React.useSyncExternalStore(
    subscribe,
    readSubmitting,
    readSubmitting
  );

  const formProps = React.useMemo(
    () => ({
      noValidate: true,
      onKeyDown: (event: React.KeyboardEvent<HTMLFormElement>) => {
        const { target } = event;

        // Enter in a single-line field moves on, as it submits a form with a submit button.
        if (
          event.key === "Enter" &&
          !event.nativeEvent.isComposing &&
          target instanceof HTMLInputElement &&
          !event.defaultPrevented
        ) {
          event.preventDefault();
          void store.next();
        }
      },
      onSubmit: (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        event.stopPropagation();
        void store.next();
      },
      ref: formRef,
    }),
    [store]
  );

  return { attempts, formProps, submitting };
};

export { useStepperFormGroup };

export type { StepperFormGroupOptions };

export {
  createStepperFormFinish,
  isEmptyValue,
  serialize,
} from "@erbium/core/stepper/form";

export type {
  StepperFieldMeta,
  StepperForm,
  StepperFormFinishOptions,
  StepperFormGroup,
} from "@erbium/core/stepper/form";
