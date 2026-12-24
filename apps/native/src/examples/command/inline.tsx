import {
  Command,
  CommandCollection,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@erbium/ui-native/components/command";

const groups = [
  { items: ["Calendar", "Notes", "Photos"], label: "Apps" },
  { items: ["Profile", "Billing"], label: "Settings" },
];

const Example = () => (
  <Command items={groups}>
    <CommandInput placeholder="Search" />
    <CommandEmpty>Nothing found.</CommandEmpty>
    <CommandList>
      {(group: (typeof groups)[number]) => (
        <CommandGroup items={group.items} key={group.label}>
          <CommandGroupLabel>{group.label}</CommandGroupLabel>
          <CommandCollection>
            {(item: string) => (
              <CommandItem key={item} value={item}>
                {item}
              </CommandItem>
            )}
          </CommandCollection>
        </CommandGroup>
      )}
    </CommandList>
  </Command>
);

export default Example;
