import { Button } from "@erbium/ui/components/button";
import {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandInput,
  CommandItem,
  CommandList,
} from "@erbium/ui/components/command";

const commandGroups = [
  {
    items: [
      { content: <> Calendar </>, disabled: false, label: "Calendar" },
      { content: <> Search Emoji </>, disabled: false, label: "Search Emoji" },
      { content: <> Calculator </>, disabled: false, label: "Calculator" },
    ],
    label: "Suggestions",
  },
];

export default function CommandBasicExample() {
  return (
    <CommandDialog>
      <CommandDialogTrigger render={<Button variant="outline" />}>
        Open command palette
        <CommandDialogShortcut />
      </CommandDialogTrigger>
      <CommandDialogPanel>
        <Command items={commandGroups}>
          <CommandInput
            aria-label="Search commands"
            placeholder="Type a command or search..."
          />
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandList>
            {(group: (typeof commandGroups)[number]) => (
              <CommandGroup key={group.label} items={group.items}>
                <CommandGroupLabel>{group.label}</CommandGroupLabel>
                <CommandCollection>
                  {(item: (typeof commandGroups)[number]["items"][number]) => (
                    <CommandItem
                      key={item.label}
                      value={item}
                      disabled={item.disabled}
                    >
                      {item.content}
                    </CommandItem>
                  )}
                </CommandCollection>
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialogPanel>
    </CommandDialog>
  );
}
