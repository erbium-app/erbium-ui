import type { StepperStepId } from "#stepper/index";
import type {
  StepperFinish,
  StepperFinishFailure,
  StepperGuard,
  StepperStore,
} from "#stepper/store";

/*
 * TanStack Form adapters without a view. The stepper owns the flow and the form owns fields and
 * validation: each step is a `FormGroup` named after the step, so a field path's first segment is
 * its step. Forms and groups are read structurally, so this package does not depend on TanStack Form.
 */

/** A TanStack store subscription: a function, or an object with `unsubscribe`, by version. */
type Unsubscribe = (() => void) | { unsubscribe: () => void };

/** The parts of a TanStack `FormGroupApi` the adapter reads. */
interface StepperFormGroup {
  name: string;
  state: {
    value: unknown;
    /** TanStack keeps a group's submit counters on its meta, beside its errors. */
    meta: {
      errors: readonly unknown[];
      submissionAttempts?: number;
      isSubmitting?: boolean;
    };
  };
  store: { subscribe: (listener: () => void) => Unsubscribe };
  handleSubmit: () => Promise<void>;
  areRelatedFieldsValid: () => boolean;
}

interface StepperFieldMeta {
  errors: readonly unknown[];
}

/** The parts of a TanStack `FormApi` the finish adapter reads. */
interface StepperForm {
  state: {
    fieldMeta: Partial<Record<string, StepperFieldMeta>>;
    isSubmitSuccessful: boolean;
  };
  handleSubmit: () => Promise<void>;
  /** Shows errors on fields, as TanStack's server errors do. */
  // oxlint-disable-next-line typescript/method-signature-style -- a method's parameter is bivariant, which lets TanStack's form, whose `onServer` type is a generic that defaults to undefined, match; a property would reject it.
  setErrorMap(errorMap: {
    onServer?: { fields: Record<string, string> };
  }): void;
}

/** Subscribes to a group's store and returns the function that ends it, whatever the version. */
const subscribeTo = (group: StepperFormGroup, listener: () => void) => {
  const subscription = group.store.subscribe(listener);

  return () => {
    if ("unsubscribe" in subscription) {
      subscription.unsubscribe();
    } else {
      subscription();
    }
  };
};

// oxlint-disable-next-line anti-slop/no-unknown-parameters, anti-slop/no-runtime-typeof -- a group's value is whatever its form holds; this only tells objects from primitives.
const isObject = (value: unknown): value is object =>
  value !== null && (typeof value === "object" || typeof value === "function");

/**
 * Whether a group's value holds no answer. Plain objects and arrays are empty when every entry is,
 * and a `Set` or `Map` when it has no entries. A file, date or other object is an answer.
 */
// oxlint-disable-next-line anti-slop/no-unknown-parameters -- a group's value is whatever its form holds; this walks it structurally and reads nothing else.
const isEmptyValue = (value: unknown): boolean => {
  if (
    value === undefined ||
    value === null ||
    value === "" ||
    value === false
  ) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.every(isEmptyValue);
  }

  if (value instanceof Set || value instanceof Map) {
    return value.size === 0;
  }

  // A primitive such as a number or `true` is an answer.
  if (!isObject(value)) {
    return false;
  }

  // Only a plain object keeps its answer in its own fields. A file, date or class instance is one.
  const prototype: unknown = Object.getPrototypeOf(value);

  return (
    (prototype === Object.prototype || prototype === null) &&
    Object.values(value).every(isEmptyValue)
  );
};

/* Not `meta.isValid`, which right after a submit can still hold the result of the one before. */
const isGroupValid = (group: StepperFormGroup) =>
  group.areRelatedFieldsValid() && group.state.meta.errors.length === 0;

/** What the adapters use of a stepper. */
type StepperFormStore = Pick<
  StepperStore,
  "clearIssues" | "get" | "invalidate"
>;

/** The serialized value each completed step had when it passed, by stepper. */
const completions = new WeakMap<StepperFormStore, Map<StepperStepId, string>>();

const completionsOf = (owner: StepperFormStore) => {
  const existing = completions.get(owner);

  if (existing !== undefined) {
    return existing;
  }

  const created = new Map<StepperStepId, string>();
  completions.set(owner, created);

  return created;
};

/* oxlint-disable anti-slop/no-unknown-parameters, anti-slop/no-unknown-returns, anti-slop/no-runtime-typeof, anti-slop/no-known-value-widening -- a JSON replacer takes and returns any value; this one only rewrites values JSON drops or rejects. */
interface FileLike {
  lastModified?: number;
  name?: string;
  size: number;
  type: string;
}

/** Whether the value is a file or blob. Read by its tag, since not every engine has the classes. */
const isFile = (value: unknown): value is FileLike =>
  /^\[object (?:Blob|File)\]$/u.test(Object.prototype.toString.call(value));

/** What tells one file from another. */
const describeFile = (value: unknown) =>
  isFile(value)
    ? {
        lastModified: value.lastModified,
        name: value.name,
        size: value.size,
        type: value.type,
      }
    : null;

// Writes values JSON drops or rejects, so replacing a file or a set entry changes the string.
const serializeEntry = (_key: string, value: unknown): unknown => {
  if (typeof value === "bigint") {
    return `${value}n`;
  }

  const file = describeFile(value);

  if (file !== null) {
    return file;
  }

  if (value instanceof Set) {
    return { set: [...value] };
  }

  if (value instanceof Map) {
    return { map: [...value] };
  }

  return value;
};
/* oxlint-enable anti-slop/no-unknown-parameters, anti-slop/no-unknown-returns, anti-slop/no-runtime-typeof, anti-slop/no-known-value-widening */

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- a group's value is whatever its form holds; it is only compared, never read.
const serialize = (value: unknown) =>
  JSON.stringify(value, serializeEntry) ?? "";

interface StepperFormGroupRules {
  /**
   * Whether an optional step counts as untouched, so Next skips it without validating.
   * Defaults to every value being empty.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the adapter reads forms structurally, so it cannot know the group's value type.
  isEmpty?: ((value: unknown) => boolean) | undefined;
  /** Runs when Next found the step invalid. */
  onInvalid?: (() => void) | undefined;
}

/** A step's guard: Next submits the group, and an untouched optional step is skipped. */
const createGroupGuard =
  (
    store: StepperFormStore,
    step: StepperStepId,
    group: StepperFormGroup,
    { isEmpty = isEmptyValue, onInvalid }: StepperFormGroupRules = {}
  ): StepperGuard =>
  async () => {
    const optional = store
      .get()
      .flow.steps.some((item) => item.id === step && item.optional === true);

    if (optional && isEmpty(group.state.value)) {
      return { status: "skip" };
    }

    await group.handleSubmit();

    if (isGroupValid(group)) {
      completionsOf(store).set(step, serialize(group.state.value));

      return { status: "valid" };
    }

    onInvalid?.();

    return { issues: group.state.meta.errors, status: "invalid" };
  };

/**
 * Keeps a step in line with its group until the returned function runs: fixing an invalid step
 * clears its mark, and with `invalidateOnEdit` a changed answer reopens a completed one.
 */
const followGroup = (
  store: StepperFormStore,
  step: StepperStepId,
  group: StepperFormGroup,
  invalidateOnEdit: boolean
) => {
  const done = completionsOf(store);

  const check = () => {
    const { state } = store.get();

    if (Object.hasOwn(state.issues, step) && isGroupValid(group)) {
      store.clearIssues(step);
    }

    if (!invalidateOnEdit || state.resolution[step] !== "complete") {
      return;
    }

    const value = serialize(group.state.value);
    const passed = done.get(step);

    if (passed === undefined) {
      // Resolved before this group mounted, for example from a snapshot.
      done.set(step, value);
    } else if (passed !== value) {
      done.delete(step);
      store.invalidate(step);
    }
  };

  check();

  return subscribeTo(group, check);
};

interface StepperFormFinishOptions {
  /**
   * Maps a thrown submit error, for example from the server, to messages by field path, so the
   * fields show them and the stepper returns to the first failing step.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- anything can be thrown; this is the caller's own parser for what its submit throws.
  fieldErrors?: (error: unknown) => Record<string, string> | undefined;
}

/** The step a field path belongs to: its first segment. */
const stepOfPath = (path: string) => path.split(/[.[]/u, 1)[0] ?? path;

const issuesOf = (form: StepperForm) => {
  const issues: Record<StepperStepId, unknown[]> = {};

  for (const [path, meta] of Object.entries(form.state.fieldMeta)) {
    if (meta !== undefined && meta.errors.length > 0) {
      const step = stepOfPath(path);
      issues[step] = [...(issues[step] ?? []), ...meta.errors];
    }
  }

  return issues;
};

/** Why the form did not submit, by step. Throws when no field says. */
const failureOf = (form: StepperForm): StepperFinishFailure => {
  const issues = issuesOf(form);

  if (Object.keys(issues).length === 0) {
    throw new Error("The form did not submit.");
  }

  return { issues };
};

/**
 * An `onFinish` that submits the whole form. Its full schema runs over every step, and the steps
 * whose fields fail become invalid, so the user is sent to the first one. A thrown error mapped
 * by `fieldErrors` is shown on its fields the same way; any other rejects the finish with `error`.
 */
const createStepperFormFinish =
  (
    form: StepperForm,
    { fieldErrors }: StepperFormFinishOptions = {}
  ): StepperFinish =>
  async () => {
    try {
      await form.handleSubmit();
    } catch (error) {
      const mapped = fieldErrors?.(error);

      if (mapped === undefined) {
        throw error;
      }

      form.setErrorMap({ onServer: { fields: mapped } });

      return {
        issues: Object.fromEntries(
          Object.entries(mapped).map(([path, message]) => [
            stepOfPath(path),
            [message],
          ])
        ),
      };
    }

    return form.state.isSubmitSuccessful ? undefined : failureOf(form);
  };

export {
  createGroupGuard,
  createStepperFormFinish,
  followGroup,
  isEmptyValue,
  serialize,
  subscribeTo,
};

export type {
  StepperFieldMeta,
  StepperForm,
  StepperFormFinishOptions,
  StepperFormGroup,
  StepperFormGroupRules,
};
