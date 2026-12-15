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
  group?: string;
  keywords?: readonly string[];
  disabled?: boolean;
}

type EditorSuggestionItem = Option &
  (
    | { command: EditorCommand }
    | { text: string }
    | { action: () => boolean | Promise<boolean> }
  );

type Provider =
  | { items: readonly EditorSuggestionItem[] }
  | {
      load: (
        request: EditorSuggestionQuery
      ) =>
        | readonly EditorSuggestionItem[]
        | Promise<readonly EditorSuggestionItem[]>;
    };

type EditorSuggestionSource = {
  allowSpaces?: boolean;
  /** Live items displayed before provider results, even while remote data loads. */
  local?: readonly EditorSuggestionItem[];
} & (
  | Provider
  | {
      providers: readonly (Provider & { id: string; label: string })[];
    }
);

const filterItems = (
  items: readonly EditorSuggestionItem[],
  query: string,
  contains: (label: string, query: string) => boolean
) =>
  items.filter((item) =>
    [item.label, ...(item.keywords ?? [])].some((label) =>
      contains(label, query.trim())
    )
  );

const searchSource = async (
  source: EditorSuggestionSource,
  request: EditorSuggestionQuery,
  contains: (label: string, query: string) => boolean
) => {
  const search = async (provider: Provider) =>
    "load" in provider
      ? await provider.load(request)
      : filterItems(provider.items, request.query, contains);

  if (!("providers" in source)) {
    return await search(source);
  }

  const groups = await Promise.allSettled(
    source.providers.map(async (provider) => {
      const items = await search(provider);

      return items.map((item) => ({
        ...item,
        id: JSON.stringify([provider.id, item.id]),
        group: provider.label,
      }));
    })
  );

  const items = groups.flatMap((group) =>
    group.status === "fulfilled" ? group.value : []
  );

  if (!items.length && groups.some((group) => group.status === "rejected")) {
    throw new Error("Suggestion provider unavailable");
  }

  return items;
};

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

export { filterItems, searchSource, matchTrigger, sourceFor, nextEnabled };

export type {
  Provider,
  EditorSuggestionQuery,
  EditorSuggestionItem,
  EditorSuggestionSource,
  EditorSuggestionSources,
};
