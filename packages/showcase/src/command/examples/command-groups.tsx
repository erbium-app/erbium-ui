import { Button } from "@erbium/ui/components/button";
import {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogTrigger,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@erbium/ui/components/command";
import { Icon } from "@erbium/ui/components/icon";

const commandGroups = [
  {
    items: [
      {
        content: (
          <>
            <Icon name="calendar-01" />
            <span>Calendar</span>
          </>
        ),
        disabled: false,
        label: "Calendar",
      },
      {
        content: (
          <>
            <Icon name="smile" />
            <span>Search Emoji</span>
          </>
        ),
        disabled: false,
        label: "Search Emoji",
      },
      {
        content: (
          <>
            <Icon name="calculator" />
            <span>Calculator</span>
          </>
        ),
        disabled: false,
        label: "Calculator",
      },
    ],
    label: "Suggestions",
  },
  {
    items: [
      {
        content: (
          <>
            <Icon name="user" />
            <span>Profile</span>
            <CommandShortcut hotkey="Mod+P" />
          </>
        ),
        disabled: false,
        label: "Profile",
      },
      {
        content: (
          <>
            <Icon name="credit-card" />
            <span>Billing</span>
            <CommandShortcut hotkey="Mod+B" />
          </>
        ),
        disabled: false,
        label: "Billing",
      },
      {
        content: (
          <>
            <Icon name="settings-01" />
            <span>Settings</span>
            <CommandShortcut hotkey="Mod+S" />
          </>
        ),
        disabled: false,
        label: "Settings",
      },
    ],
    label: "Settings",
  },
];

export default function CommandWithGroupsExample() {
  return (
    <CommandDialog>
      <CommandDialogTrigger render={<Button variant="outline" />}>
        Open command palette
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
