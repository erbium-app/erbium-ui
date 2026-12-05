/*
 * Turning typed and pasted text into tags, without React. A delimiter ends a tag as it is typed;
 * pasted text also splits on line breaks and tabs, so a column copied from a spreadsheet becomes
 * one tag per cell. Every candidate is normalized, then checked: an empty one is skipped, and a
 * duplicate, one past the limit, or one `validate` refuses is rejected with its reason. Safe to
 * import on a server.
 */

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
  /** Characters or strings that end a tag. Defaults to a comma. */
  delimiters?: readonly string[] | undefined;
  /** The most tags the value holds. */
  max?: number | undefined;
  /** Keeps a tag that is already in the value. */
  allowDuplicates?: boolean | undefined;
  /** Turns a candidate into its tag. Defaults to trimming the surrounding whitespace. */
  normalize?: ((text: string) => string) | undefined;
  /** Accepts or refuses a normalized tag, given the tags before it. */
  validate?: ((tag: string, value: readonly string[]) => boolean) | undefined;
}

/** Typed text split where a delimiter ends a tag. */
interface TypedDraft {
  /** Finished candidates, before the last delimiter. */
  candidates: string[];
  /** The text after the last delimiter, still being typed. */
  draft: string;
}

/** The result of adding candidates: the next value, and what was added and rejected. */
interface TagAddition {
  value: string[];
  added: string[];
  rejected: TagRejection[];
}

const DEFAULT_DELIMITERS: readonly string[] = [","];

/** Line breaks and tabs: a pasted list or spreadsheet column splits on them too. */
const PASTE_SEPARATORS: readonly string[] = ["\r\n", "\n", "\r", "\t"];

const trim = (text: string) => text.trim();

const escapePattern = (text: string) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** One pattern matching any separator, the longest first so `\r\n` is not cut in two. */
const separatorPattern = (separators: readonly string[]) =>
  new RegExp(
    [...new Set(separators)]
      .filter((separator) => separator !== "")
      .toSorted((first, second) => second.length - first.length)
      .map(escapePattern)
      .join("|"),
    "u"
  );

const resolveDelimiters = (rules: TagRules) =>
  rules.delimiters ?? DEFAULT_DELIMITERS;

/** Whether the text holds any of the separators. */
const hasDelimiter = (
  text: string,
  delimiters: readonly string[] = DEFAULT_DELIMITERS
) =>
  delimiters.some((delimiter) => delimiter !== "" && text.includes(delimiter));

/** Splits text on the delimiters, keeping empty pieces. */
const splitOn = (text: string, separators: readonly string[]) =>
  separators.some((separator) => separator !== "")
    ? text.split(separatorPattern(separators))
    : [text];

/**
 * Splits typed text where a delimiter ends a tag. Every piece before the last delimiter is a
 * finished candidate; the text after it is still being typed.
 */
const splitDraft = (
  text: string,
  delimiters: readonly string[] = DEFAULT_DELIMITERS
): TypedDraft => {
  const pieces = splitOn(text, delimiters);

  return { candidates: pieces.slice(0, -1), draft: pieces.at(-1) ?? "" };
};

/** Splits pasted text into candidates, on the delimiters, line breaks, and tabs. */
const splitPaste = (
  text: string,
  delimiters: readonly string[] = DEFAULT_DELIMITERS
): string[] => splitOn(text, [...delimiters, ...PASTE_SEPARATORS]);

/** Whether pasted text holds more than one candidate, so it should split instead of insert. */
const isListPaste = (
  text: string,
  delimiters: readonly string[] = DEFAULT_DELIMITERS
) => hasDelimiter(text, [...delimiters, ...PASTE_SEPARATORS]);

/**
 * Adds candidates to the value in order, each checked against the tags before it, so a pasted
 * list cannot add the same tag twice or run past `max`. Empty candidates are skipped, not
 * rejected: a trailing comma or a blank line is not a mistake.
 */
const addTags = (
  value: readonly string[],
  candidates: readonly string[],
  source: TagCreateReason,
  rules: TagRules = {}
): TagAddition => {
  const { allowDuplicates = false, max, normalize = trim, validate } = rules;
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

/** Whether the value holds as many tags as it may. */
const isFull = (value: readonly string[], max: number | undefined) =>
  max !== undefined && value.length >= max;

export {
  addTags,
  DEFAULT_DELIMITERS,
  hasDelimiter,
  isFull,
  isListPaste,
  PASTE_SEPARATORS,
  resolveDelimiters,
  splitDraft,
  splitPaste,
};

export type {
  TagAddition,
  TagCreateReason,
  TagRejectReason,
  TagRejection,
  TagRules,
  TypedDraft,
};
