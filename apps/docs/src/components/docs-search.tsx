import { Button } from "@erbium/ui/components/button";
import {
  Command,
  CommandCollection,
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
import { useRouter } from "@tanstack/react-router";

import { nativeNavigationGroups, navigationGroups } from "@/content/catalog";

import type { Platform } from "./platform-tabs";

const platformLabels = {
  native: "React Native",
  web: "Web",
} as const;

type PlatformLabel = (typeof platformLabels)[keyof typeof platformLabels];

interface SearchPage {
  description: string;
  href: string;
  label: string;
  platform: PlatformLabel;
  section: string;
  title: string;
}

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
      label: title,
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

// The search palette: a page per item from either platform, filtered by title, section,
// description, and platform.
export const SearchPanel = () => {
  const router = useRouter();

  return (
    <CommandDialogPanel
      title="Search documentation"
      description="Find a component, guide, hook, or foundation."
      className="sm:max-w-xl"
    >
      <Command
        items={searchGroups}
        itemToStringValue={(item) =>
          `${item.title} ${item.section} ${item.description} ${item.platform}`
        }
      >
        <CommandInput
          aria-label="Search documentation"
          placeholder="Search documentation…"
        />
        <CommandEmpty>No matching documentation.</CommandEmpty>
        <CommandList>
          {(group: SearchGroup) => (
            <CommandGroup key={group.label} items={group.items}>
              <CommandGroupLabel>{group.label}</CommandGroupLabel>
              <CommandCollection>
                {(item: SearchPage) => (
                  <CommandItem
                    key={item.href}
                    value={item}
                    onClick={() => {
                      void router.navigate({ to: item.href });
                    }}
                  >
                    <span className="min-w-0 truncate">{item.title}</span>
                    <span className="ms-auto shrink-0 text-metadata text-muted-foreground">
                      {item.platform}
                    </span>
                  </CommandItem>
                )}
              </CommandCollection>
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialogPanel>
  );
};
