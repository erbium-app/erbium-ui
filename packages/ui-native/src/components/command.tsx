import { Autocomplete as AutocompletePrimitive } from "@erbium-ui/react-native/autocomplete";
import type { AutocompleteRootProps } from "@erbium-ui/react-native/autocomplete";
import type {
  ComboboxItemProps,
  ComboboxItemValue,
} from "@erbium-ui/react-native/combobox";
import { useDrawerPopup } from "@erbium-ui/react-native/drawer";
import * as React from "react";

import { scoped } from "#components/text-scope";
import { buttonIconClassNames } from "#lib/button-variants";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import {
  ComboboxCollection,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
} from "./combobox";
import type { ComboboxInputProps } from "./combobox";
import { Drawer, DrawerTrigger } from "./drawer";
import type { DrawerProps } from "./drawer";
import { fullHeight, PickerPanel, pickerRowClassName } from "./picker-drawer";
import type { PickerPanelProps } from "./picker-drawer";

/** Closes the palette around a command. `null` for commands in a page. */
const CloseContext = React.createContext<(() => void) | null>(null);

interface CommandProps<TItem extends ComboboxItemValue> extends Omit<
  AutocompleteRootProps<TItem>,
  "defaultOpen" | "onOpenChange" | "open"
> {
  className?: string | undefined;
}

/** Commands to search and run, in a page or in a `CommandDialogPanel`. */
const Command = <TItem extends ComboboxItemValue>({
  autoHighlight = true,
  children,
  className,
  onValueChange,
  ...props
}: CommandProps<TItem>) => {
  const isInPalette = React.useContext(CloseContext) !== null;

  return (
    <AutocompletePrimitive.Root<TItem>
      autoHighlight={autoHighlight}
      {...props}
      onValueChange={(value, details) => {
        // A command runs. Its name is not the next search.
        if (details.reason === "item-press") {
          details.cancel();
        } else {
          onValueChange?.(value, details);
        }
      }}
    >
      <Box
        className={cn(
          "text-popover-foreground",
          isInPalette
            ? "flex-1"
            : "w-full overflow-hidden rounded-xl surface-overlay",
          className
        )}
      >
        {children}
      </Box>
    </AutocompletePrimitive.Root>
  );
};

type CommandDialogProps = Omit<
  DrawerProps,
  "defaultSnapPoint" | "onSnapPointChange" | "snapPoint" | "snapPoints"
>;

/** A command palette in a drawer. */
const CommandDialog = (props: CommandDialogProps) => (
  <Drawer {...props} snapPoints={fullHeight} />
);

const CommandDialogTrigger = DrawerTrigger;

const Palette = ({ children }: React.PropsWithChildren) => {
  const { setOpen } = useDrawerPopup();

  const close = React.useCallback(() => {
    setOpen(false, "item-press");
  }, [setOpen]);

  return (
    <CloseContext.Provider value={close}>{children}</CloseContext.Provider>
  );
};

/** The palette's surface. Place a `Command` directly inside it. */
const CommandDialogPanel = ({
  "aria-label": label = "Command palette",
  children,
  ...props
}: PickerPanelProps) => (
  <PickerPanel aria-label={label} {...props}>
    <Palette>{children}</Palette>
  </PickerPanel>
);

/** The search. In a palette it takes the keyboard as soon as it opens. */
const CommandInput = (props: ComboboxInputProps) => {
  const isInPalette = React.useContext(CloseContext) !== null;

  return <ComboboxInput autoFocus={isInPalette} {...props} />;
};

type CommandItemProps<TItem extends ComboboxItemValue> = Styled<
  ComboboxItemProps<TItem>
>;

/** A command. `onSelect` runs it, and a palette around it then closes. */
const CommandItem = <TItem extends ComboboxItemValue = ComboboxItemValue>({
  children,
  className,
  onSelect,
  ...props
}: CommandItemProps<TItem>) => {
  const close = React.useContext(CloseContext);

  const row = scoped(
    cn(pickerRowClassName, "text-popover-foreground", className),
    children,
    buttonIconClassNames.default
  );

  return (
    <AutocompletePrimitive.Item<TItem>
      role="button"
      {...props}
      className={({ highlighted }) =>
        cn(row.className, highlighted && "bg-accent")
      }
      onSelect={() => {
        onSelect?.();
        close?.();
      }}
    >
      {row.children}
    </AutocompletePrimitive.Item>
  );
};

export {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogTrigger,
  CommandInput,
  CommandItem,
  ComboboxCollection as CommandCollection,
  ComboboxEmpty as CommandEmpty,
  ComboboxGroup as CommandGroup,
  ComboboxLabel as CommandGroupLabel,
  ComboboxList as CommandList,
  ComboboxSeparator as CommandSeparator,
};

export type { CommandDialogProps, CommandItemProps, CommandProps };
