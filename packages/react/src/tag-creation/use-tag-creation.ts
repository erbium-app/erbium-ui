import type { ComboboxRoot } from "@base-ui/react/combobox";
import type { BaseUIEvent } from "@base-ui/react/types";
import {
  addTags,
  DEFAULT_DELIMITERS,
  PASTE_SEPARATORS,
  splitTags,
} from "@erbium/core/tag-creation";
import type {
  TagCreateReason,
  TagRejection,
  TagRules,
} from "@erbium/core/tag-creation";
import * as React from "react";

import { createChangeDetails } from "#internal/change-details";
import type { ChangeDetails } from "#internal/change-details";
import { useControlledState } from "#internal/use-controlled-state";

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
  /** Characters or strings that end a tag as it is typed. Defaults to a comma. */
  delimiters?: readonly string[] | undefined;
  /** Called with the candidates an action rejected, such as a duplicate or one past `max`. */
  onReject?: ((rejections: TagRejection[]) => void) | undefined;
  /**
   * What happens to unfinished text on blur: `keep` leaves it in the input, `commit` turns it
   * into a tag, `discard` clears it. Defaults to `keep`, since focus may move to a picker.
   */
  blurBehavior?: TagBlurBehavior | undefined;
  /** Words the live region reads for an action. Defaults to English sentences. */
  getAnnouncement?: ((announcement: TagAnnouncement) => string) | undefined;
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
  /**
   * The candidates the last action refused, as a new list each time; empty after an action that
   * refused none. Show why, or replay error feedback when it changes.
   */
  rejected: TagRejection[];
  rootProps: TagRootProps;
  inputProps: TagInputProps;
}

const noTags: readonly string[] = [];

const noRejections: TagRejection[] = [];

const rejectionTexts: Record<
  TagRejection["reason"],
  (tag: string, max: number | undefined) => string
> = {
  duplicate: (tag) => `${tag} is already added`,
  invalid: (tag) => `${tag} is not valid`,
  max: (_tag, max) => `Limit of ${max} reached, remove a tag to add more`,
};

const defaultAnnouncement = ({
  added,
  count,
  max,
  rejected,
  removed,
}: TagAnnouncement) => {
  const sentences: string[] = [];

  if (added.length > 0) {
    sentences.push(`Added ${added.join(", ")}`);
  }

  if (removed.length > 0) {
    sentences.push(`Removed ${removed.join(", ")}`);
  }

  for (const { reason, tag } of rejected) {
    sentences.push(rejectionTexts[reason](tag, max));
  }

  if (
    added.length > 0 &&
    max !== undefined &&
    count >= max &&
    !rejected.some(({ reason }) => reason === "max")
  ) {
    sentences.push(`Limit of ${max} reached`);
  }

  return [...new Set(sentences)].join(". ");
};

/** The tags in `from` that `tags` does not hold, counting repeats. */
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
  delimiters = DEFAULT_DELIMITERS,
  getAnnouncement = defaultAnnouncement,
  inputValue: inputValueProp,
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
  const [rejected, setRejected] = React.useState(noRejections);

  const changeInput = (next: string) => {
    setInputValue(next);
    onInputValueChange?.(next);
  };

  const announce = (action: Omit<TagAnnouncement, "max">) => {
    const message = getAnnouncement({ ...action, max });

    if (message !== "") {
      // A live region reads a message again only when it changes, so a repeat alternates a
      // trailing no-break space, which is not read.
      setAnnouncement((previous) =>
        previous === message ? `${message} ` : message
      );
    }
  };

  /** Applies a change the user may cancel, then announces it. */
  const change = (
    next: string[],
    added: string[],
    removed: string[],
    refused: TagRejection[],
    details: TagChangeDetails
  ) => {
    setRejected(refused.length > 0 ? refused : noRejections);

    if (added.length > 0 || removed.length > 0) {
      onValueChange?.(next, details);

      if (details.isCanceled) {
        announce({
          added: [],
          count: value.length,
          removed: [],
          rejected: refused,
        });

        return false;
      }

      setValue(next);
    }

    announce({ count: next.length, rejected: refused, added, removed });

    return true;
  };

  /**
   * Turns candidates into tags and leaves `draft` in the input. Rejected text a user can fix,
   * invalid or past `max`, goes back in front of the draft; a duplicate is already a tag, so its
   * text clears.
   */
  const create = (
    candidates: readonly string[],
    draft: string,
    source: TagCreateReason,
    event: Event
  ) => {
    const result = addTags(value, candidates, source, {
      allowDuplicates,
      max,
      normalize,
      validate,
    });

    if (result.rejected.length > 0) {
      onReject?.(result.rejected);
    }

    change(
      result.value,
      result.added,
      [],
      result.rejected,
      createChangeDetails(source, event, { added: result.added, removed: [] })
    );

    const kept = result.rejected.find(({ reason }) => reason !== "duplicate");

    changeInput(`${kept?.text ?? ""}${draft}`);
  };

  const rootProps: TagRootProps = {
    inputValue,
    onInputValueChange: (next, details) => {
      const pieces =
        details.reason === "input-change"
          ? splitTags(next, delimiters)
          : [next];

      // A typed delimiter finishes every tag before it; the text after it is still being typed.
      if (pieces.length > 1) {
        create(
          pieces.slice(0, -1),
          pieces.at(-1) ?? "",
          "delimiter",
          details.event
        );
      } else {
        changeInput(next);
      }
    },
    onValueChange: (next, details) => {
      const added = without(next, value);
      const removed = without(value, next);

      const accepted = change(
        next,
        added,
        removed,
        [],
        createChangeDetails(details.reason, details.event, { added, removed })
      );

      if (!accepted) {
        details.cancel();
      }
    },
    value: [...value],
  };

  const inputProps: TagInputProps = {
    onBlur: (event) => {
      if (inputValue === "") {
        return;
      }

      if (blurBehavior === "commit") {
        create([inputValue], "", "blur", event.nativeEvent);
      } else if (blurBehavior === "discard") {
        changeInput("");
      }
    },
    onKeyDown: (event) => {
      if (
        event.key !== "Enter" ||
        event.nativeEvent.isComposing ||
        // The combobox picks the highlighted suggestion.
        event.currentTarget.hasAttribute("aria-activedescendant") ||
        inputValue.trim() === ""
      ) {
        return;
      }

      // Adding a tag is not a form submission, and the combobox must not close and clear the
      // input, which would drop text a rejection leaves there to fix.
      event.preventDefault();
      event.preventBaseUIHandler();
      create([inputValue], "", "enter", event.nativeEvent);
    },
    onPaste: (event) => {
      const text = event.clipboardData.getData("text/plain");
      const separators = [...delimiters, ...PASTE_SEPARATORS];

      // A single value pastes as text.
      if (splitTags(text, separators).length < 2) {
        return;
      }

      event.preventDefault();

      const input = event.currentTarget;
      const start = input.selectionStart ?? inputValue.length;
      const end = input.selectionEnd ?? start;
      const pasted = `${inputValue.slice(0, start)}${text}${inputValue.slice(end)}`;

      create(splitTags(pasted, separators), "", "paste", event.nativeEvent);
    },
  };

  return {
    announcement,
    inputProps,
    rejected,
    inputValue,
    rootProps,
    full: max !== undefined && value.length >= max,
    value: [...value],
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
