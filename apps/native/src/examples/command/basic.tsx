import { Button } from "@erbium/ui-native/components/button";
import {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogTrigger,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@erbium/ui-native/components/command";
import { Icon } from "@erbium/ui-native/components/icon";
import { toast } from "@erbium/ui-native/components/toast";

const commands = [
  { icon: "calendar-01", label: "Open calendar" },
  { icon: "user", label: "Invite a person" },
  { icon: "settings-01", label: "Change settings" },
] as const;

const Example = () => (
  <CommandDialog>
    <CommandDialogTrigger
      render={
        <Button className="self-center" variant="outline">
          Run a command
        </Button>
      }
    />
    <CommandDialogPanel>
      <Command items={commands}>
        <CommandInput placeholder="Search commands" />
        <CommandEmpty>No command found.</CommandEmpty>
        <CommandList>
          {(command: (typeof commands)[number]) => (
            <CommandItem
              key={command.label}
              onSelect={() => {
                toast.add({ title: command.label });
              }}
              value={command}
            >
              <Icon name={command.icon} />
              {command.label}
            </CommandItem>
          )}
        </CommandList>
      </Command>
    </CommandDialogPanel>
  </CommandDialog>
);

export default Example;
