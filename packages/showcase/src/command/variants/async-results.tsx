import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
  CommandEmpty,
} from "@erbium/ui/components/command";
import { Spinner } from "@erbium/ui/components/spinner";
import { useMemo, useState } from "react";

import { useSimulatedFetch } from "#loading.tsx";

const actions = [
  {
    description: "Continue working in this workspace",
    id: "open",
    label: "Open project",
  },
  {
    description: "Share access to this workspace",
    id: "invite",
    label: "Invite teammate",
  },
  {
    description: "Download a copy of your work",
    id: "export",
    label: "Export project",
  },
];

export default function AsyncResultsExample() {
  const [query, setQuery] = useState("");

  const [preview, setPreview] = useState<
    (typeof actions)[number] | undefined
  >();

  const [selected, setSelected] = useState("No command selected.");
  const { data: answered = "" } = useSimulatedFetch(query, { latency: 300 });
  const loading = answered !== query;

  const items = useMemo(
    () =>
      actions.filter((item) =>
        item.label.toLowerCase().includes(answered.toLowerCase())
      ),
    [answered]
  );

  return (
    <div className="grid w-80 max-w-full gap-related">
      <Command
        items={loading ? [] : items}
        filter={null}
        value={query}
        onValueChange={setQuery}
        itemToStringValue={(action) => action.label}
        onItemHighlighted={setPreview}
        aria-busy={loading || undefined}
      >
        <CommandInput
          aria-label="Search workspace commands"
          placeholder="Search workspace commands…"
        />
        <CommandEmpty className="not-empty:flex not-empty:h-10 not-empty:items-center not-empty:justify-center not-empty:py-0">
          {loading ? (
            <Spinner aria-label="Searching commands" />
          ) : (
            "No commands found."
          )}
        </CommandEmpty>
        <CommandList>
          {(action: (typeof actions)[number]) => (
            <CommandItem
              key={action.id}
              value={action}
              onClick={() => {
                setSelected(action.label);
              }}
            >
              {action.label}
            </CommandItem>
          )}
        </CommandList>
      </Command>
      <p className="text-caption text-muted-foreground">
        {preview?.description ?? "Highlight a command to preview it."}
      </p>
      <output className="text-control">{selected}</output>
    </div>
  );
}
