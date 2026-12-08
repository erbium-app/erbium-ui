import { Autocomplete as CommandPrimitive } from "@base-ui/react/autocomplete";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { RegisterableHotkey } from "@tanstack/react-hotkeys";
import * as React from "react";

import { searchInputClassName } from "../classes/menu-search";
import { focusSearchInput } from "../lib/focus-search-input";
import { ModalHotkeysScope } from "../lib/modal-hotkeys-scope";
import { cn } from "../lib/utils";
import { Button } from "./button";
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogDescription,
  DialogTitle,
} from "./dialog";
import { Icon } from "./icon";
import { Kbd } from "./kbd";
import { ScrollArea } from "./scroll-area";
import { Separator } from "./separator";

type CommandProps<ItemValue> = Omit<
  CommandPrimitive.Root.Props<ItemValue>,
  "items"
> & {
  items?: readonly ItemValue[];
  className?: string;
};

interface CommandComponent {
  <Items extends readonly { items: readonly unknown[] }[]>(
    props: Omit<
      CommandPrimitive.Root.Props<Items[number]["items"][number]>,
      "items"
    > & {
      items: Items;
      className?: string;
    }
  ): React.JSX.Element;
  <ItemValue>(props: CommandProps<ItemValue>): React.JSX.Element;
}

const Command: CommandComponent = <ItemValue,>({
  className,
  children,
  autoHighlight = "always",
  keepHighlight = true,
  ...props
}: CommandProps<ItemValue>): React.JSX.Element => (
  <CommandPrimitive.Root
    autoHighlight={autoHighlight}
    keepHighlight={keepHighlight}
    {...props}
    inline
    open
  >
    <div
      data-slot="command"
      className={cn(
        "flex min-h-0 w-full flex-col overflow-hidden rounded-xl surface-overlay text-popover-foreground in-data-[slot=dialog-panel]:rounded-none in-data-[slot=dialog-panel]:border-0 in-data-[slot=dialog-panel]:bg-transparent in-data-[slot=dialog-panel]:shadow-none in-data-[slot=drawer-popup]:rounded-none in-data-[slot=drawer-popup]:border-0 in-data-[slot=drawer-popup]:bg-transparent in-data-[slot=drawer-popup]:shadow-none in-data-[slot=popover-content]:rounded-none in-data-[slot=popover-content]:border-0 in-data-[slot=popover-content]:bg-transparent in-data-[slot=popover-content]:shadow-none",
        className
      )}
    >
      {children}
    </div>
  </CommandPrimitive.Root>
);

const CommandCollection = CommandPrimitive.Collection;

const CommandGroupLabel = ({
  className,
  ...props
}: CommandPrimitive.GroupLabel.Props) => (
  <CommandPrimitive.GroupLabel
    data-slot="command-group-label"
    className={cn(
      "px-2 py-1.5 text-control-sm text-muted-foreground",
      className
    )}
    {...props}
  />
);

const CommandDialogViewport = ({
  className,
  ...props
}: DialogPrimitive.Viewport.Props) => (
  <DialogPrimitive.Viewport
    data-slot="command-dialog-viewport"
    className={cn(
      "fixed inset-0 z-50 flex flex-col items-center px-4 py-[max(--spacing(4),4vh)] sm:py-[10vh]",
      className
    )}
    {...props}
  />
);

interface CommandDialogState {
  handle: DialogPrimitive.Handle<unknown>;
  /** The shortcut this dialog owns, or `null` when it owns none. */
  hotkey: RegisterableHotkey | null;
}

const CommandDialogContext = React.createContext<CommandDialogState | null>(
  null
);

/*
 * Several command dialogs can be mounted at once, such as examples on a documentation page. Only
 * one may answer a shortcut, so the first one mounted owns it. A dialog inside another, such as an
 * example inside an app's shell, never takes the shortcut from it.
 */
const hotkeyOwners = new Map<string, string[]>();
const ownerListeners = new Set<() => void>();

const subscribeToOwners = (notify: () => void) => {
  ownerListeners.add(notify);

  return () => {
    ownerListeners.delete(notify);
  };
};

const setOwners = (key: string, owners: string[]) => {
  hotkeyOwners.set(key, owners);

  for (const notify of ownerListeners) {
    notify();
  }
};

// Queues a dialog for a shortcut and returns how to leave the queue.
const claimHotkey = (key: string | null, id: string) => {
  if (key !== null) {
    setOwners(key, [...(hotkeyOwners.get(key) ?? []), id]);
  }

  return () => {
    if (key !== null) {
      setOwners(
        key,
        (hotkeyOwners.get(key) ?? []).filter((owner) => owner !== id)
      );
    }
  };
};

const useOwnsHotkey = (hotkey: RegisterableHotkey | null) => {
  const id = React.useId();
  const key = hotkey === null ? null : JSON.stringify(hotkey);

  React.useEffect(() => claimHotkey(key, id), [key, id]);

  return React.useSyncExternalStore(
    subscribeToOwners,
    () => key !== null && hotkeyOwners.get(key)?.[0] === id,
    // The server assumes ownership, so the trigger renders its shortcut on the first paint.
    () => key !== null
  );
};

type CommandDialogProps = Omit<
  DialogPrimitive.Root.Props,
  "children" | "handle" | "modal"
> & {
  children: React.ReactNode;
  /** The shortcut that opens and closes the palette. `null` registers none. */
  hotkey?: RegisterableHotkey | null;
};

/**
 * A command palette. It owns its open state and its shortcut, Mod+K by default: render a
 * `CommandDialogTrigger` and a `CommandDialogPanel` anywhere inside it. Wrap a whole app's frame
 * so a trigger in the sidebar and the shortcut open the same palette.
 */
const CommandDialog = ({
  hotkey = "Mod+K",
  children,
  ...props
}: CommandDialogProps) => {
  const handle = React.useMemo(() => DialogPrimitive.createHandle(), []);
  const nested = React.use(CommandDialogContext) !== null;
  const ownsHotkey = useOwnsHotkey(nested ? null : hotkey);
  const ownedHotkey = ownsHotkey ? hotkey : null;

  const state = React.useMemo(
    () => ({ handle, hotkey: ownedHotkey }),
    [handle, ownedHotkey]
  );

  // The open panel suspends the page's hotkeys, so this only opens it; the panel closes it.
  useHotkey(
    ownedHotkey,
    () => {
      handle.open(null);
    },
    { requireReset: true }
  );

  return (
    <CommandDialogContext value={state}>
      <Dialog handle={handle} {...props}>
        {children}
      </Dialog>
    </CommandDialogContext>
  );
};

const useCommandDialog = (part: string) => {
  const state = React.use(CommandDialogContext);

  if (state === null) {
    throw new Error(`${part} must be used inside CommandDialog.`);
  }

  return state;
};

const CommandDialogTrigger = ({ ...props }: DialogPrimitive.Trigger.Props) => (
  <DialogPrimitive.Trigger data-slot="command-dialog-trigger" {...props} />
);

/** The palette's shortcut, for its trigger. Renders nothing while the palette owns none. */
const CommandDialogShortcut = (
  props: Omit<React.ComponentProps<typeof Kbd>, "hotkey" | "children">
) => {
  const { hotkey } = useCommandDialog("CommandDialogShortcut");

  if (hotkey === null) {
    return null;
  }

  return <Kbd data-slot="command-dialog-shortcut" hotkey={hotkey} {...props} />;
};

// Items inside a panel close its palette after running. Items on the page do not.
const CommandDialogPanelContext =
  React.createContext<DialogPrimitive.Handle<unknown> | null>(null);

// Registered inside the panel, the only place hotkeys still work while it is open.
const CloseOnHotkey = () => {
  const { handle, hotkey } = useCommandDialog("CommandDialogPanel");

  useHotkey(
    hotkey,
    () => {
      handle.close();
    },
    { requireReset: true }
  );

  return null;
};

/** The palette's modal surface. Place a `Command` directly inside it. */
const CommandDialogPanel = ({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  className,
  showCloseButton = false,
  container,
  ...props
}: DialogPrimitive.Popup.Props &
  Pick<DialogPrimitive.Portal.Props, "container"> & {
    title?: string;
    description?: string;
    showCloseButton?: boolean;
  }) => {
  const { handle } = useCommandDialog("CommandDialogPanel");

  return (
    <DialogPortal container={container}>
      <DialogOverlay />
      <CommandDialogViewport>
        <DialogPrimitive.Popup
          data-slot="dialog-panel"
          className={cn(
            "relative flex max-h-105 min-h-0 w-full max-w-xl flex-col overflow-hidden rounded-xl surface-modal text-caption text-popover-foreground duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          <ModalHotkeysScope>
            <CloseOnHotkey />
            <DialogTitle className="sr-only">{title}</DialogTitle>
            <DialogDescription className="sr-only">
              {description}
            </DialogDescription>
            <CommandDialogPanelContext value={handle}>
              {children}
            </CommandDialogPanelContext>
            {showCloseButton && (
              <DialogPrimitive.Close
                data-slot="dialog-close"
                render={
                  <Button
                    variant="ghost"
                    className="absolute inset-e-2 top-2"
                    size="icon-sm"
                  />
                }
              >
                <Icon name="x" />
                <span className="sr-only">Close</span>
              </DialogPrimitive.Close>
            )}
          </ModalHotkeysScope>
        </DialogPrimitive.Popup>
      </CommandDialogViewport>
    </DialogPortal>
  );
};

const CommandInput = ({
  className,
  ...props
}: CommandPrimitive.Input.Props) => (
  <div data-slot="command-input-wrapper">
    <div
      className="flex search-input-row items-center"
      onPointerDown={(event) => {
        focusSearchInput(event.currentTarget, event);
      }}
    >
      <Icon
        name="search-01"
        aria-hidden="true"
        className="size-control-icon shrink-0 text-muted-foreground"
      />
      <CommandPrimitive.Input
        data-slot="command-input"
        className={cn(searchInputClassName, className)}
        {...props}
      />
    </div>
    <Separator variant="full" />
  </div>
);

const CommandList = ({
  className,
  children,
  ...props
}: CommandPrimitive.List.Props) => (
  <ScrollArea
    className="flex max-h-72 min-h-0 flex-col overflow-hidden overscroll-contain"
    fade="vertical"
    scrollbar="thin"
    viewportClassName="min-h-0 max-h-72 flex-1 overflow-x-hidden! scroll-py-1"
  >
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn("outline-none not-empty:p-1", className)}
      {...props}
    >
      {children}
    </CommandPrimitive.List>
  </ScrollArea>
);

const CommandEmpty = ({
  className,
  ...props
}: CommandPrimitive.Empty.Props) => (
  <CommandPrimitive.Empty
    data-slot="command-empty"
    className={cn(
      "text-center text-control not-empty:py-6 empty:py-0",
      className
    )}
    {...props}
  />
);

const CommandGroup = ({
  className,
  ...props
}: CommandPrimitive.Group.Props) => (
  <CommandPrimitive.Group
    data-slot="command-group"
    className={cn("overflow-hidden text-foreground", className)}
    {...props}
  />
);

const CommandSeparator = ({
  className,
  ...props
}: CommandPrimitive.Separator.Props) => (
  <CommandPrimitive.Separator
    data-slot="command-separator"
    render={<Separator />}
    className={cn("-mx-1 my-1", className)}
    {...props}
  />
);

/**
 * A command. Run it from `onClick`, which also handles Enter. In a palette, the item closes the
 * palette after running; call `event.preventDefault()` to keep it open.
 */
const CommandItem = ({
  className,
  children,
  onClick,
  ...props
}: CommandPrimitive.Item.Props) => {
  const palette = React.use(CommandDialogPanelContext);

  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      onClick={(event) => {
        onClick?.(event);

        if (!event.defaultPrevented) {
          palette?.close();
        }
      }}
      className={cn(
        "group/command-item relative flex row-size cursor-default items-center rounded-md text-control-sm whitespace-nowrap outline-hidden select-none hover:bg-accent hover:text-accent-foreground data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-control-icon hover:*:[svg]:text-accent-foreground data-highlighted:*:[svg]:text-accent-foreground",
        className
      )}
      {...props}
    >
      {children}
    </CommandPrimitive.Item>
  );
};

const CommandShortcut = ({
  className,
  ...props
}: React.ComponentProps<typeof Kbd>) => (
  <Kbd
    data-slot="command-shortcut"
    className={cn(
      "ms-auto group-hover/command-item:text-accent-foreground group-data-highlighted/command-item:text-accent-foreground",
      className
    )}
    {...props}
  />
);

export {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
