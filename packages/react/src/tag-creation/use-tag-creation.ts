import type { ComboboxRoot } from "@base-ui/react/combobox";
import type { BaseUIEvent } from "@base-ui/react/types";
import * as React from "react";

import { createChangeDetails } from "../internal/change-details";
import type { ChangeDetails } from "../internal/change-details";
import { useControlledState } from "../internal/use-controlled-state";
import {
  addTags,
  hasDelimiter,
  isFull,
  isListPaste,
  resolveDelimiters,
  splitDraft,
  splitPaste,
} from "./core";
import type { TagCreateReason, TagRejection, TagRules } from "./core";

/** What changed the tags: text turned into tags, or a combobox change such as a chip removal. */
type TagChangeReason = TagCreateReason | ComboboxRoot.ChangeEventReason;

type TagChangeDetails = ChangeDetails<
  TagChangeReason,
  {
    /** Tags the change adds. */
    added: string[];
    /** Tags the change removes. */
    removed: string[];
  }
>;

/** What one action did, for a screen reader to hear. */
interface TagAnnouncement {
  added: string[];
  removed: string[];
  rejected: TagRejection[];
  /** How many tags the value holds after the action. */
  count: number;
  max: number | undefined;
}

/** What happens to unfinished text when the input loses focus. */
type TagBlurBehavior = "keep" | "commit" | "discard";

interface UseTagCreationOptions extends TagRules {
  /** The tags. Controlled. */
  value?: readonly string[] | undefined;
  /** The tags when uncontrolled. */
  defaultValue?: readonly string[] | undefined;
  /** Called with the next tags before they apply. `details.cancel()` keeps the current ones. */
  onValueChange?:
    | ((value: string[], details: TagChangeDetails) => void)
    | undefined;
  /** The unfinished text in the input. Controlled. */
  inputValue?: string | undefined;
  /** The unfinished text when uncontrolled. */
  defaultInputValue?: string | undefined;
  onInputValueChange?: ((inputValue: string) => void) | undefined;
  /** Called with the candidates an action rejected, such as a duplicate or one past `max`. */
  onReject?: ((rejections: TagRejection[]) => void) | undefined;
  /**
   * What happens to unfinished text on blur: `keep` leaves it in the input, `commit` turns it
   * into a tag, `discard` clears it. Defaults to `keep`, since focus may move to a picker.
   */
  blurBehavior?: TagBlurBehavior | undefined;
  /** The text a tag is read as. Defaults to the tag itself. */
  itemToStringLabel?: ((tag: string) => string) | undefined;
  /** Words the live region reads for an action. Defaults to English sentences. */
  getAnnouncement?:
    | ((
        announcement: TagAnnouncement,
        label: (tag: string) => string
      ) => string)
    | undefined;
}

/** Props for `Combobox.Root`, with `multiple`. */
interface TagRootProps {
  value: string[];
  onValueChange: (
    value: string[],
    details: ComboboxRoot.ChangeEventDetails
  ) => void;
  inputValue: string;
  onInputValueChange: (
    inputValue: string,
    details: ComboboxRoot.ChangeEventDetails
  ) => void;
}

/** Props for `Combobox.Input`. */
interface TagInputProps {
  onKeyDown: (
    event: BaseUIEvent<React.KeyboardEvent<HTMLInputElement>>
  ) => void;
  onPaste: (event: React.ClipboardEvent<HTMLInputElement>) => void;
  onBlur: (event: React.FocusEvent<HTMLInputElement>) => void;
}

interface UseTagCreationReturn {
  /** The tags. */
  value: string[];
  /** The unfinished text. */
  inputValue: string;
  /** Whether the tags reached `max`. */
  full: boolean;
  /** The last action in words, for a polite live region. Empty until something happens. */
  announcement: string;
  /** Turns the unfinished text into a tag. Returns whether it was added. */
  commit: (source?: TagCreateReason, event?: Event) => boolean;
  rootProps: TagRootProps;
  inputProps: TagInputProps;
}

const noTags: readonly string[] = [];

const identity = (tag: string) => tag;

const list = (tags: readonly string[], label: (tag: string) => string) =>
  tags.map(label).join(", ");

const rejectionTexts: Record<
  TagRejection["reason"],
  (tag: string, max: number | undefined) => string
> = {
  duplicate: (tag) => `${tag} is already added`,
  invalid: (tag) => `${tag} is not valid`,
  max: (_tag, max) => `Limit of ${max} reached, remove a tag to add more`,
};

const defaultAnnouncement = (
  { added, count, max, rejected, removed }: TagAnnouncement,
  label: (tag: string) => string
) => {
  const sentences: string[] = [];

  if (added.length > 0) {
    sentences.push(`Added ${list(added, label)}`);
  }

  if (removed.length > 0) {
    sentences.push(`Removed ${list(removed, label)}`);
  }

  for (const rejection of rejected) {
    sentences.push(rejectionTexts[rejection.reason](label(rejection.tag), max));
  }

  if (
    added.length > 0 &&
    max !== undefined &&
    count >= max &&
    !rejected.some((rejection) => rejection.reason === "max")
  ) {
    sentences.push(`Limit of ${max} reached`);
  }

  return [...new Set(sentences)].join(". ");
};

/**
 * The rejected text that stays in the input, so it can be fixed or added once there is room. A
 * duplicate is already a tag, so its text clears.
 */
const fixable = (rejected: readonly TagRejection[]) =>
  rejected.find((rejection) => rejection.reason !== "duplicate");

const without = (from: readonly string[], tags: readonly string[]) => {
  const rest = [...tags];

  return from.filter((tag) => {
    const index = rest.indexOf(tag);

    if (index === -1) {
      return true;
    }

    rest.splice(index, 1);

    return false;
  });
};

/**
 * Tags typed into a multiple combobox. Spread `rootProps` on the combobox root and `inputProps`
 * on its input: a delimiter or Enter turns the typed text into a tag, a pasted list adds one tag
 * per item, and every candidate is normalized and checked first. Chips, their keyboard, removal,
 * suggestions, and the form value stay with the combobox.
 *
 * Enter picks the highlighted suggestion when there is one, and adds the typed text otherwise.
 */
const useTagCreation = ({
  allowDuplicates,
  blurBehavior = "keep",
  defaultInputValue = "",
  defaultValue = noTags,
  delimiters: delimitersProp,
  getAnnouncement = defaultAnnouncement,
  inputValue: inputValueProp,
  itemToStringLabel = identity,
  max,
  normalize,
  onInputValueChange,
  onReject,
  onValueChange,
  validate,
  value: valueProp,
}: UseTagCreationOptions = {}): UseTagCreationReturn => {
  const [value, setValue] = useControlledState<readonly string[]>(
    valueProp,
    defaultValue
  );

  const [inputValue, setInputValue] = useControlledState(
    inputValueProp,
    defaultInputValue
  );

  const [announcement, setAnnouncement] = React.useState("");

  const rules: TagRules = {
    delimiters: delimitersProp,
    allowDuplicates,
    max,
    normalize,
    validate,
  };

  const delimiters = resolveDelimiters(rules);

  const changeDraft = (next: string) => {
    setInputValue(next);
    onInputValueChange?.(next);
  };

  const announce = (action: Omit<TagAnnouncement, "max">) => {
    const message = getAnnouncement({ ...action, max }, itemToStringLabel);

    if (message !== "") {
      // A live region reads a message again only when it changes, so a repeat alternates a
      // trailing no-break space, which is not read.
      setAnnouncement((previous) =>
        previous === message ? `${message} ` : message
      );
    }
  };

  /** Adds candidates, reports what was rejected, and returns what was rejected. */
  const create = (
    candidates: readonly string[],
    source: TagCreateReason,
    event: Event | undefined
  ) => {
    const result = addTags(value, candidates, source, rules);
    let { added } = result;

    if (added.length > 0) {
      const details = createChangeDetails(source, event, {
        added,
        removed: [],
      });

      onValueChange?.(result.value, details);

      if (details.isCanceled) {
        added = [];
      } else {
        setValue(result.value);
      }
    }

    if (result.rejected.length > 0) {
      onReject?.(result.rejected);
    }

    announce({
      added,
      count: value.length + added.length,
      rejected: result.rejected,
      removed: [],
    });

    return { added, rejected: result.rejected };
  };

  const commit = (source: TagCreateReason = "enter", event?: Event) => {
    if (inputValue.trim() === "") {
      return false;
    }

    const { added, rejected } = create([inputValue], source, event);

    if (fixable(rejected) === undefined) {
      changeDraft("");
    }

    return added.length > 0;
  };

  const rootProps: TagRootProps = {
    inputValue,
    onInputValueChange: (next, details) => {
      if (
        details.reason !== "input-change" ||
        !hasDelimiter(next, delimiters)
      ) {
        changeDraft(next);

        return;
      }

      // A typed delimiter finishes every tag before it.
      const { candidates, draft } = splitDraft(next, delimiters);
      const { rejected } = create(candidates, "delimiter", details.event);
      const kept = fixable(rejected);

      changeDraft(kept === undefined ? draft : `${kept.text}${draft}`);
    },
    onValueChange: (next, details) => {
      const added = without(next, value);
      const removed = without(value, next);

      const change = createChangeDetails(details.reason, details.event, {
        added,
        removed,
      });

      onValueChange?.(next, change);

      if (change.isCanceled) {
        details.cancel();

        return;
      }

      setValue(next);
      announce({ count: next.length, rejected: [], added, removed });
    },
    value: [...value],
  };

  const inputProps: TagInputProps = {
    onBlur: (event) => {
      if (blurBehavior === "commit") {
        commit("blur", event.nativeEvent);
      } else if (blurBehavior === "discard" && inputValue !== "") {
        changeDraft("");
      }
    },
    onKeyDown: (event) => {
      const input = event.currentTarget;

      if (
        event.key !== "Enter" ||
        event.nativeEvent.isComposing ||
        // The combobox picks the highlighted suggestion.
        input.hasAttribute("aria-activedescendant") ||
        inputValue.trim() === ""
      ) {
        return;
      }

      // Adding a tag is not a form submission, and the combobox must not close and clear the
      // input, which would drop text a rejection leaves there to fix.
      event.preventDefault();
      event.preventBaseUIHandler();
      commit("enter", event.nativeEvent);
    },
    onPaste: (event) => {
      const text = event.clipboardData.getData("text/plain");

      if (!isListPaste(text, delimiters)) {
        return;
      }

      event.preventDefault();

      const input = event.currentTarget;
      const start = input.selectionStart ?? inputValue.length;
      const end = input.selectionEnd ?? start;
      const pasted = `${inputValue.slice(0, start)}${text}${inputValue.slice(end)}`;

      create(splitPaste(pasted, delimiters), "paste", event.nativeEvent);
      changeDraft("");
    },
  };

  return {
    full: isFull(value, max),
    value: [...value],
    announcement,
    commit,
    inputProps,
    inputValue,
    rootProps,
  };
};

export { useTagCreation };

export type {
  TagAnnouncement,
  TagBlurBehavior,
  TagChangeDetails,
  TagChangeReason,
  TagInputProps,
  TagRootProps,
  UseTagCreationOptions,
  UseTagCreationReturn,
};
