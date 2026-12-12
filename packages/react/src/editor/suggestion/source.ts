import { findSuggestionMatch } from "@tiptap/suggestion";

import type { EditorCommand } from "#editor/core";

interface EditorSuggestionQuery {
  scopeKey: string;
  query: string;
  signal: AbortSignal;
}

interface Option {
  id: string;
  label: string;
  keywords?: readonly string[];
  disabled?: boolean;
}

type EditorSuggestionItem = Option &
  (
    | { command: EditorCommand }
    | { text: string }
    | { action: () => boolean | Promise<boolean> }
  );

type EditorSuggestionSource = { allowSpaces?: boolean } & (
  | { items: readonly EditorSuggestionItem[] }
  | {
      load: (
        request: EditorSuggestionQuery
      ) =>
        | readonly EditorSuggestionItem[]
        | Promise<readonly EditorSuggestionItem[]>;
    }
);

type EditorSuggestionSources = Partial<
  Record<"@" | "/", EditorSuggestionSource>
>;

const triggers = ["@", "/"] as const;

const sourceFor = (sources: EditorSuggestionSources, text: string) =>
  text.startsWith("@") ? sources["@"] : sources["/"];

const matchTrigger = (
  sources: EditorSuggestionSources,
  config: Parameters<typeof findSuggestionMatch>[0]
) => {
  let closest: ReturnType<typeof findSuggestionMatch> = null;

  for (const char of triggers) {
    const source = sources[char];

    if (!source) {
      continue;
    }

    const match = findSuggestionMatch({
      ...config,
      char,
      allowSpaces: source.allowSpaces ?? false,
    });

    if (match && (!closest || match.range.from > closest.range.from)) {
      closest = match;
    }
  }

  return closest;
};

const nextEnabled = (
  items: readonly EditorSuggestionItem[],
  index: number,
  step: number
) => {
  for (let count = 0; count < items.length; count += 1) {
    const next = (index + step * (count + 1) + items.length) % items.length;

    if (items[next]?.disabled !== true) {
      return next;
    }
  }

  return -1;
};

export { matchTrigger, sourceFor, nextEnabled };

export type {
  EditorSuggestionQuery,
  EditorSuggestionItem,
  EditorSuggestionSource,
  EditorSuggestionSources,
};
