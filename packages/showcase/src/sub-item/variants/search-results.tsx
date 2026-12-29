import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@erbium/ui/components/command";
import { Icon } from "@erbium/ui/components/icon";
import { SubItem, SubItems } from "@erbium/ui/components/sub-item";
import { matchesSearch } from "@erbium/ui/lib/search-match";
import { useState } from "react";

const pages = [
  { headings: ["Sizes", "Loading", "Shortcuts"], title: "Button" },
  { headings: ["Sizes", "Fallback"], title: "Avatar" },
  { headings: ["Resizing", "Search", "Views"], title: "Sidebar" },
];

/** The pages that match, or hold a heading that does. */
const search = (query: string) =>
  pages.flatMap(({ headings, title }) => {
    const found =
      query.trim() === ""
        ? []
        : headings.filter((heading) => matchesSearch(heading, query));

    return found.length > 0 || matchesSearch(title, query)
      ? [{ headings: found, items: [title, ...found], title }]
      : [];
  });

export default function SubItemSearchResultsExample() {
  const [query, setQuery] = useState("");

  return (
    <Command
      className="w-80"
      filter={null}
      items={search(query)}
      value={query}
      onValueChange={setQuery}
    >
      <CommandInput aria-label="Search pages" placeholder="Search pages…" />
      <CommandEmpty>No pages found.</CommandEmpty>
      <CommandList>
        {({ headings, items, title }: ReturnType<typeof search>[number]) => (
          <CommandGroup key={title} items={items}>
            <CommandItem value={title}>
              <Icon name="file-01" className="text-muted-foreground" />
              {title}
            </CommandItem>
            {headings.length > 0 && (
              <SubItems aria-label={`On ${title}`}>
                {headings.map((heading) => (
                  <SubItem
                    key={heading}
                    render={<CommandItem value={heading} />}
                  >
                    {heading}
                  </SubItem>
                ))}
              </SubItems>
            )}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}
