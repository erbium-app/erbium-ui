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
import {
  describeTagAction,
  differenceOfTags,
} from "@erbium/core/tag-creation/changes";
import type { TagAnnouncement } from "@erbium/core/tag-creation/changes";
import * as React from "react";
import { AccessibilityInfo } from "react-native";

import type { InputProps } from "#input/index";
import type { ChangeDetails } from "#internal/change-details";
import { useControlledState } from "#internal/use-controlled-state";

/** What changed the tags: text turned into tags, or a tag taken out. */
type TagChangeReason = TagCreateReason | "backspace" | "remove";

type TagChangeDetails = ChangeDetails<TagChangeReason>;

/** What happens to unfinished text when the input loses focus. */
type TagBlurBehavior = "commit" | "discard" | "keep";

interface UseTagCreationOptions extends TagRules {
  /** @default "keep" */
  blurBehavior?: TagBlurBehavior | undefined;
  defaultInputValue?: string | undefined;
  defaultValue?: readonly string[] | undefined;
  /** Characters or strings that end a tag as it is typed. @default [","] */
  delimiters?: readonly string[] | undefined;
  /** Words a screen reader hears for an action. By default English sentences. */
  getAnnouncement?: ((announcement: TagAnnouncement) => string) | undefined;
  /** The unfinished text in the input. */
  inputValue?: string | undefined;
  onInputValueChange?: ((inputValue: string) => void) | undefined;
  /** Runs with the candidates an action refused, such as a duplicate or one past `max`. */
  onReject?: ((rejections: TagRejection[]) => void) | undefined;
  onValueChange?:
    | ((value: readonly string[], details: TagChangeDetails) => void)
    | undefined;
  value?: readonly string[] | undefined;
}

/** Props for `Input`. */
type TagInputProps = Required<
  Pick<
    InputProps,
    | "onBlur"
    | "onKeyPress"
    | "onSubmitEditing"
    | "onValueChange"
    | "submitBehavior"
    | "value"
  >
>;

interface UseTagCreationReturn {
  /** Whether the tags reached `max`. */
  full: boolean;
  inputProps: TagInputProps;
  /** The candidates the last action refused; empty after an action that refused none. */
  rejected: readonly TagRejection[];
  remove: (tag: string) => void;
  value: readonly string[];
}

const noTags: readonly string[] = [];
const noRejections: readonly TagRejection[] = [];

/**
 * Tags typed into a field. Spread `inputProps` on an `Input`: a delimiter or the return key turns
 * the text into a tag, a pasted list adds one tag per item, and backspace in an empty field takes
 * the last tag out. Every candidate is trimmed and checked first.
 */
const useTagCreation = ({
  blurBehavior = "keep",
  defaultInputValue = "",
  defaultValue = noTags,
  delimiters = DEFAULT_DELIMITERS,
  getAnnouncement = describeTagAction,
  inputValue: inputValueProp,
  onInputValueChange,
  onReject,
  onValueChange,
  value: valueProp,
  ...rules
}: UseTagCreationOptions = {}): UseTagCreationReturn => {
  const { max } = rules;

  const [value, setValue] = useControlledState<
    readonly string[],
    TagChangeReason
  >({ defaultValue, onChange: onValueChange, value: valueProp });

  const [inputValue, setInputValue] = useControlledState<string, "input">({
    defaultValue: defaultInputValue,
    onChange: (next) => onInputValueChange?.(next),
    value: inputValueProp,
  });

  const [rejected, setRejected] = React.useState(noRejections);

  /** Applies a change the app may cancel, then tells screen readers. */
  const change = (
    next: readonly string[],
    refused: TagRejection[],
    reason: TagChangeReason
  ) => {
    const added = differenceOfTags(next, value);
    const removed = differenceOfTags(value, next);
    const isChange = added.length > 0 || removed.length > 0;
    const stood = isChange && setValue(next, reason);

    setRejected(refused.length > 0 ? refused : noRejections);

    const message = getAnnouncement({
      added: stood ? added : [],
      count: stood ? next.length : value.length,
      max,
      rejected: refused,
      removed: stood ? removed : [],
    });

    if (message !== "") {
      AccessibilityInfo.announceForAccessibility(message);
    }

    return !isChange || stood;
  };

  /**
   * Turns candidates into tags and leaves `draft` in the input. Refused text that can be corrected
   * goes back in front of it; a duplicate is already a tag, so its text clears.
   */
  const create = (
    candidates: readonly string[],
    draft: string,
    source: TagCreateReason
  ) => {
    const result = addTags(value, candidates, source, rules);

    if (result.rejected.length > 0) {
      onReject?.(result.rejected);
    }

    if (!change(result.value, result.rejected, source)) {
      return;
    }

    const kept = result.rejected.find(({ reason }) => reason !== "duplicate");
    setInputValue(`${kept?.text ?? ""}${draft}`, "input");
  };

  const inputProps: TagInputProps = {
    onBlur: () => {
      if (blurBehavior === "commit" && inputValue !== "") {
        create([inputValue], "", "blur");
      } else if (blurBehavior === "discard") {
        setInputValue("", "input");
      }
    },
    onKeyPress: ({ nativeEvent }) => {
      if (nativeEvent.key === "Backspace" && inputValue === "") {
        change(value.slice(0, -1), [], "backspace");
      }
    },
    onSubmitEditing: () => {
      if (inputValue.trim() !== "") {
        create([inputValue], "", "enter");
      }
    },
    onValueChange: (next) => {
      // React Native has no paste event. A line break or tab cannot be typed into one line.
      const pasted = splitTags(next, PASTE_SEPARATORS).length > 1;

      const pieces = splitTags(
        next,
        pasted ? [...delimiters, ...PASTE_SEPARATORS] : delimiters
      );

      if (pasted) {
        create(pieces, "", "paste");
      } else if (pieces.length > 1) {
        // The text after the last delimiter is still being typed.
        create(pieces.slice(0, -1), pieces.at(-1) ?? "", "delimiter");
      } else {
        setInputValue(next, "input");
      }
    },
    // The return key adds a tag and keeps the keyboard for the next one.
    submitBehavior: "submit",
    value: inputValue,
  };

  return {
    full: max !== undefined && value.length >= max,
    inputProps,
    rejected,
    remove: (tag) => {
      const index = value.indexOf(tag);

      if (index !== -1) {
        change(value.toSpliced(index, 1), [], "remove");
      }
    },
    value,
  };
};

export { useTagCreation };

export type {
  TagBlurBehavior,
  TagChangeDetails,
  TagChangeReason,
  TagInputProps,
  UseTagCreationOptions,
  UseTagCreationReturn,
};

export type { TagAnnouncement } from "@erbium/core/tag-creation/changes";

export * from "@erbium/core/tag-creation";
