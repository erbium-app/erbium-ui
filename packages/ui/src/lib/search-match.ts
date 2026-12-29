/*
 * How every search in the design system compares text with what was typed, so a field highlights
 * exactly what it filtered by. A query is split into words, and each has to appear somewhere in
 * the text, in any order. Case, accents and punctuation are ignored: "resume" finds "Résumé" and
 * "dropdown" finds "Drop-down".
 */

/** Part of a text, from `start` up to but not including `end`. */
interface TextRange {
  end: number;
  start: number;
}

interface FoldedText {
  /** Where each character of `text` ends in the original. */
  ends: number[];
  /** Where each character of `text` starts in the original. */
  starts: number[];
  text: string;
}

const punctuation = /\p{P}/gu;

const foldCharacter = (character: string) =>
  character.toLowerCase().normalize("NFKD").replaceAll(/\p{M}/gu, "");

// Folding can lengthen a text ("ﬁ" is two letters) or shorten it (a loose accent is none), so each
// folded character remembers where it came from.
const foldText = (original: string, keepsPunctuation: boolean): FoldedText => {
  const folded: FoldedText = { ends: [], starts: [], text: "" };
  let start = 0;

  for (const character of original) {
    const end = start + character.length;
    const letters = foldCharacter(character);

    if (letters === "" && folded.ends.length > 0) {
      // A loose accent belongs to the letter before it.
      folded.ends[folded.ends.length - 1] = end;
    } else if (keepsPunctuation || letters.replaceAll(punctuation, "") !== "") {
      for (const letter of letters.split("")) {
        folded.text += letter;
        folded.starts.push(start);
        folded.ends.push(end);
      }
    }

    start = end;
  }

  return folded;
};

const foldWord = (word: string) => {
  const folded = foldText(word, true).text;
  const letters = folded.replaceAll(punctuation, "");

  // A word of punctuation alone, such as "/", is searched for as it is.
  return { keepsPunctuation: letters === "", text: letters || folded };
};

/**
 * A whole text ready to compare, without the places. Fold a large body of text once and look for
 * folded words in it with `includes`, rather than match it again on every key.
 */
const searchText = (text: string) => {
  const folded = foldCharacter(text);

  return folded.replaceAll(punctuation, "") || folded;
};

/** The words of a query. Empty while nothing is searched for. */
const searchWords = (query: string): readonly string[] =>
  query.split(/\s+/u).filter((word) => foldWord(word).text !== "");

/** Whether every word appears in the text. Without words, everything matches. */
const matchesWords = (text: string, words: readonly string[]) =>
  words.every((word) => {
    const { keepsPunctuation, text: folded } = foldWord(word);

    return foldText(text, keepsPunctuation).text.includes(folded);
  });

/** Whether a text matches what was typed. Fits the `filter` of a menu or select. */
const matchesSearch = (text: string, query: string) =>
  matchesWords(text, searchWords(query));

const mergeRanges = (ranges: TextRange[]) => {
  const merged: TextRange[] = [];

  for (const range of ranges.toSorted((a, b) => a.start - b.start)) {
    const last = merged.at(-1);

    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }

  return merged;
};

/** Every place a word appears in the text, in order, with touching ones joined. */
const findWords = (text: string, words: readonly string[]): TextRange[] => {
  const found: TextRange[] = [];

  for (const word of words) {
    const { keepsPunctuation, text: folded } = foldWord(word);
    const { ends, starts, text: within } = foldText(text, keepsPunctuation);

    if (folded === "") {
      continue;
    }

    for (
      let at = within.indexOf(folded);
      at !== -1;
      at = within.indexOf(folded, at + folded.length)
    ) {
      found.push({
        end: ends[at + folded.length - 1] ?? text.length,
        start: starts[at] ?? 0,
      });
    }
  }

  return mergeRanges(found);
};

// Reads an item as Base UI does: by its converter, its label, its value, then as text.
const itemText = <Item>(
  item: Item,
  itemToString: ((item: Item) => string) | undefined
): string => {
  if (itemToString) {
    return itemToString(item);
  }

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- An item is whatever the caller lists: text, or an object that holds it.
  if (item !== null && typeof item === "object") {
    if ("label" in item) {
      return itemText(item.label, undefined);
    }

    return "value" in item ? itemText(item.value, undefined) : "";
  }

  return String(item ?? "");
};

/** The `filter` of a combobox or autocomplete, which lists items rather than text. */
const matchesItem = <Item>(
  item: Item,
  query: string,
  itemToString?: (item: Item) => string
) => matchesSearch(itemText(item, itemToString), query);

export {
  findWords,
  matchesItem,
  matchesSearch,
  matchesWords,
  searchText,
  searchWords,
};

export type { TextRange };
