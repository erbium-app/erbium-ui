import { Button } from "@erbium/ui/components/button";
import {
  Command,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@erbium/ui/components/command";
import { Icon } from "@erbium/ui/components/icon";
import { SubItem, SubItems } from "@erbium/ui/components/sub-item";
import { useRouter } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState } from "react";

import { nativeNavigationGroups, navigationGroups } from "@/content/catalog";
import { createSearch } from "@/content/search";
import type { SearchMatch, SearchPage, SearchResult } from "@/content/search";

import type { Platform } from "./platform-tabs";

const platformLabels = {
  native: "React Native",
  web: "Web",
} as const;

interface SearchGroup {
  items: SearchPage[];
  label: string;
}

interface SearchableGroup {
  items: readonly {
    description: string;
    href: string;
    section: string;
    title: string;
  }[];
  title: string;
}

const searchable = (
  groups: readonly SearchableGroup[],
  platform: Platform
): SearchGroup[] =>
  groups.map((group) => ({
    items: group.items.map(({ description, href, section, title }) => ({
      platform: platformLabels[platform],
      description,
      href,
      section,
      title,
    })),
    label: group.title,
  }));

/** Both platforms' pages, merged by section so the same component appears side by side. */
const searchGroups = (() => {
  const merged = new Map<string, SearchGroup>();

  for (const group of [
    ...searchable(navigationGroups, "web"),
    ...searchable(nativeNavigationGroups, "native"),
  ]) {
    const existing = merged.get(group.label);

    if (existing === undefined) {
      merged.set(group.label, group);
    } else {
      existing.items.push(...group.items);
    }
  }

  return [...merged.values()];
})();

export const SearchTrigger = () => (
  <CommandDialogTrigger
    render={
      <Button
        variant="outline"
        className="w-full justify-start text-muted-foreground"
      />
    }
  >
    <Icon name="search-01" />
    <span className="min-w-0 flex-1 truncate text-start">
      Search documentation…
    </span>
    {/* Touch screens have no keyboard to press it on. */}
    <CommandDialogShortcut className="pointer-coarse:hidden" />
  </CommandDialogTrigger>
);

const searchPages = searchGroups.flatMap((group) => group.items);

const nameSearch = createSearch(searchPages, {});

const loadSearch = async () => {
  try {
    const { default: index } = await import("virtual:docs-search");

    return createSearch(searchPages, index);
  } catch {
    // Offline, the names still work.
    return nameSearch;
  }
};

/** Finds pages by name at once, and by what is on them once their text has loaded. */
const useDocsSearch = () => {
  const [search, setSearch] = useState(() => nameSearch);

  useEffect(() => {
    let isOpen = true;

    const load = async () => {
      const loaded = await loadSearch();

      if (isOpen) {
        setSearch(() => loaded);
      }
    };

    void load();

    return () => {
      isOpen = false;
    };
  }, []);

  return search;
};

/** A place the palette leads to: a page, or a heading on it. */
interface Destination {
  hash?: string;
  href: string;
}

const PageRow = ({
  page,
  onOpen,
}: {
  page: SearchPage;
  onOpen: (to: Destination) => void;
}) => (
  <CommandItem
    value={page}
    onClick={() => {
      onOpen({ href: page.href });
    }}
  >
    <Icon name="file-01" className="text-muted-foreground" />
    <span className="min-w-0 truncate">{page.title}</span>
    <span className="ms-auto shrink-0 text-metadata text-muted-foreground">
      {page.platform}
    </span>
  </CommandItem>
);

const MatchRow = ({
  match,
  page,
  onOpen,
}: {
  match: SearchMatch;
  page: SearchPage;
  onOpen: (to: Destination) => void;
}) => (
  <SubItem
    render={
      <CommandItem
        value={match}
        onClick={() => {
          onOpen({ hash: match.id, href: page.href });
        }}
      />
    }
  >
    <span className="flex min-w-0 flex-col">
      <span className="truncate">{match.title}</span>
      {match.excerpt !== undefined && (
        <span className="truncate text-metadata text-muted-foreground">
          {match.excerpt}
        </span>
      )}
    </span>
  </SubItem>
);

/** A page that matched, and what matched on it. */
const ResultRows = ({
  result: { matches, more, page },
  onOpen,
}: {
  result: SearchResult;
  onOpen: (to: Destination) => void;
}) => (
  <>
    <PageRow page={page} onOpen={onOpen} />
    {matches.length > 0 && (
      <SubItems aria-label={`On ${page.title}`}>
        {matches.map((match) => (
          <MatchRow key={match.id} match={match} page={page} onOpen={onOpen} />
        ))}
        {more > 0 && (
          <SubItem className="flex min-h-row items-center text-metadata text-muted-foreground">
            {more} more on this page
          </SubItem>
        )}
      </SubItems>
    )}
  </>
);

/** What the list shows: the pages by section, or a group for each page a search found. */
interface PaletteGroup {
  items: (SearchMatch | SearchPage)[];
  key: string;
  label?: string;
  result?: SearchResult;
}

const browseGroups: PaletteGroup[] = searchGroups.map((group) => ({
  ...group,
  key: group.label,
}));

const isPage = (item: SearchMatch | SearchPage): item is SearchPage =>
  "href" in item;

// The search palette: every page from either platform, then, while searched, the pages that match
// by name or by what is on them, each with the headings that matched under it.
export const SearchPanel = () => (
  <CommandDialogPanel
    title="Search documentation"
    description="Find a component, guide, hook, or foundation, or what is written about it."
    className="sm:max-w-xl"
  >
    <SearchCommand />
  </CommandDialogPanel>
);

const SearchCommand = () => {
  const router = useRouter();
  const search = useDocsSearch();
  const [query, setQuery] = useState("");
  const settled = useDeferredValue(query);

  const groups = useMemo(
    () =>
      settled.trim() === ""
        ? browseGroups
        : search(settled).map((result): PaletteGroup => ({
            items: [result.page, ...result.matches],
            key: result.page.href,
            result,
          })),
    [search, settled]
  );

  const open = ({ hash, href }: Destination) => {
    void router.navigate({ hash, to: href });
  };

  return (
    <Command
      // The search above has already chosen and sorted them.
      filter={null}
      items={groups}
      itemToStringValue={(item) => item.title}
      value={query}
      onValueChange={setQuery}
    >
      <CommandInput
        aria-label="Search documentation"
        placeholder="Search documentation…"
      />
      <CommandEmpty>No matching documentation.</CommandEmpty>
      <CommandList>
        {({ items, key, label, result }: PaletteGroup) => (
          <CommandGroup key={key} items={items}>
            {label !== undefined && (
              <CommandGroupLabel>{label}</CommandGroupLabel>
            )}
            {result === undefined ? (
              items.map((item) =>
                isPage(item) ? (
                  <PageRow key={item.href} page={item} onOpen={open} />
                ) : null
              )
            ) : (
              <ResultRows result={result} onOpen={open} />
            )}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
};
