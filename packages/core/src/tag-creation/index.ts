/*
 * Turning text into tags, without React. Text splits into candidates at separators: the
 * delimiters as it is typed, and line breaks and tabs as well when it is pasted, so a column
 * copied from a spreadsheet becomes one tag per cell. Each candidate is normalized, then checked
 * against the tags before it: an empty one is skipped, and a duplicate, one past the limit, or
 * one `validate` refuses is rejected with its reason. Safe to import on a server.
 */
import { sorted } from "#internal/sorted";

/** Why a candidate did not become a tag. */
type TagRejectReason = "duplicate" | "max" | "invalid";

/** What turned text into tags. */
type TagCreateReason = "enter" | "delimiter" | "paste" | "blur";

/** A candidate that did not become a tag. */
interface TagRejection {
  /** The text as typed or pasted. */
  text: string;
  /** The text after `normalize`: the tag it would have been. */
  tag: string;
  reason: TagRejectReason;
  source: TagCreateReason;
}

interface TagRules {
  /** The most tags the value holds. */
  max?: number | undefined;
  /** Keeps a tag that is already in the value. */
  allowDuplicates?: boolean | undefined;
  /** Turns a candidate into its tag. Defaults to trimming the surrounding whitespace. */
  normalize?: ((text: string) => string) | undefined;
  /** Accepts or refuses a normalized tag, given the tags before it. */
  validate?: ((tag: string, value: readonly string[]) => boolean) | undefined;
}

/** The result of adding candidates: the next value, and what was added and rejected. */
interface TagAddition {
  value: string[];
  added: string[];
  rejected: TagRejection[];
}

const DEFAULT_DELIMITERS: readonly string[] = [","];

/** What pasted text also splits on: line breaks and tabs. */
const PASTE_SEPARATORS: readonly string[] = ["\r\n", "\n", "\r", "\t"];

const trim = (text: string) => text.trim();

const escapePattern = (text: string) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/**
 * Splits text at any of the separators, keeping empty pieces, so the last piece is the text
 * after the last separator. The longest separator matches first, so `\r\n` is one break.
 */
const splitTags = (text: string, separators: readonly string[]): string[] => {
  const patterns = sorted(
    [...new Set(separators)].filter((separator) => separator !== ""),
    (first, second) => second.length - first.length
  ).map(escapePattern);

  return patterns.length === 0
    ? [text]
    : text.split(new RegExp(patterns.join("|"), "u"));
};

/**
 * Adds candidates to the value in order, each checked against the tags before it, so a pasted
 * list cannot add the same tag twice or run past `max`. Empty candidates are skipped, not
 * rejected: a trailing comma or a blank line is not a mistake.
 */
const addTags = (
  value: readonly string[],
  candidates: readonly string[],
  source: TagCreateReason,
  { allowDuplicates = false, max, normalize = trim, validate }: TagRules = {}
): TagAddition => {
  const next = [...value];
  const present = new Set(value);
  const added: string[] = [];
  const rejected: TagRejection[] = [];

  for (const text of candidates) {
    const tag = normalize(text);

    if (tag === "") {
      continue;
    }

    let reason: TagRejectReason | undefined;

    if (!allowDuplicates && present.has(tag)) {
      reason = "duplicate";
    } else if (max !== undefined && next.length >= max) {
      reason = "max";
    } else if (validate !== undefined && !validate(tag, next)) {
      reason = "invalid";
    }

    if (reason === undefined) {
      next.push(tag);
      present.add(tag);
      added.push(tag);
    } else {
      rejected.push({ reason, source, tag, text });
    }
  }

  return { added, rejected, value: next };
};

export { addTags, DEFAULT_DELIMITERS, PASTE_SEPARATORS, splitTags };

export type {
  TagAddition,
  TagCreateReason,
  TagRejectReason,
  TagRejection,
  TagRules,
};
