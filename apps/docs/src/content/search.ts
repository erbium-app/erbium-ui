import {
  findWords,
  searchText,
  searchWords,
} from "@erbium/ui/lib/search-match";

/** One heading of a page and the prose under it. The page's introduction has no `id` or `title`. */
export interface SearchSection {
  id: string;
  text: string;
  title: string;
}

/** The sections of each page, by route. */
export type SearchIndex = Record<string, SearchSection[]>;

export interface SearchPage {
  description: string;
  href: string;
  platform: string;
  section: string;
  title: string;
}

/** A heading that matched, and the words around the match when its title doesn't show it. */
export interface SearchMatch {
  excerpt: string | undefined;
  id: string;
  title: string;
}

export interface SearchResult {
  /** The best few headings that matched. */
  matches: SearchMatch[];
  /** How many more there are. */
  more: number;
  page: SearchPage;
}

const matchesPerPage = 3;
const pagesShown = 20;
const excerptLength = 90;

const hasWords = (text: string, words: readonly string[]) =>
  words.every((word) => text.includes(word));

/** The words around the first match, cut at spaces. */
const excerptOf = (text: string, words: readonly string[]) => {
  const at = Math.min(
    ...findWords(text, words).map(({ start }) => start),
    text.length
  );

  const from = at < 30 ? 0 : text.lastIndexOf(" ", at - 20) + 1;
  const rest = text.slice(from);

  const shown =
    rest.length > excerptLength
      ? `${rest.slice(0, rest.lastIndexOf(" ", excerptLength))}…`
      : rest;

  return from > 0 ? `…${shown}` : shown;
};

interface FoldedSection extends SearchSection {
  body: string;
  heading: string;
}

/** What a section adds to the page's own name, or `null` when it says nothing more. */
const matchSection = (
  { body, heading, id, text, title }: FoldedSection,
  pageTitle: string,
  words: readonly string[]
) => {
  // Words may be split between the page's name and what is on it, as in "sidebar search".
  const rest = words.filter((word) => !pageTitle.includes(word));
  // Naming the page alone finds the page, and whatever repeats its name in a heading.
  const sought = rest.length === 0 ? words : rest;
  const isNamed = hasWords(heading, sought);

  if (
    id === "" ||
    (rest.length === 0 && !isNamed) ||
    !hasWords(`${heading}\n${body}`, sought)
  ) {
    return null;
  }

  const excerpt = isNamed
    ? undefined
    : excerptOf(
        text,
        sought.filter((word) => body.includes(word))
      );

  return { isNamed, match: { excerpt, id, title } };
};

interface FoldedPage {
  about: string;
  page: SearchPage;
  sections: FoldedSection[];
  title: string;
}

/** How a page answers the query, with a score to sort it by, or `null` when it doesn't. */
const matchPage = (
  { about, page, sections, title }: FoldedPage,
  words: readonly string[]
) => {
  const found = sections.flatMap(
    (section) => matchSection(section, title, words) ?? []
  );

  const intro = sections.find(({ id }) => id === "")?.body ?? "";

  if (found.length === 0 && !hasWords(`${about}\n${intro}`, words)) {
    return null;
  }

  const matches = found
    .toSorted((a, b) => Number(b.isNamed) - Number(a.isNamed))
    .map(({ match }) => match);

  let score = 0;

  if (hasWords(title, words)) {
    // The shorter the title, the more of it was typed.
    score = 4 - title.length / 1000;
  } else if (hasWords(about, words)) {
    score = 3;
  } else if (found.some(({ isNamed }) => isNamed)) {
    score = 2;
  }

  return {
    result: {
      matches: matches.slice(0, matchesPerPage),
      more: Math.max(0, matches.length - matchesPerPage),
      page,
    },
    score,
  };
};

/** Searches the pages by name and by what is on them. The index is folded once, not per key. */
export const createSearch = (
  pages: readonly SearchPage[],
  index: SearchIndex
) => {
  const folded = pages.map((page) => ({
    page,
    about: searchText(
      `${page.title} ${page.section} ${page.description} ${page.platform}`
    ),
    sections: (index[page.href] ?? []).map((section) => ({
      ...section,
      body: searchText(section.text),
      heading: searchText(section.title),
    })),
    title: searchText(page.title),
  }));

  return (query: string): SearchResult[] => {
    const words = searchWords(query).map(searchText);

    if (words.length === 0) {
      return [];
    }

    return folded
      .flatMap((page) => matchPage(page, words) ?? [])
      .toSorted((a, b) => b.score - a.score)
      .slice(0, pagesShown)
      .map(({ result }) => result);
  };
};
