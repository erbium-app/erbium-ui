import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import {
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuShortcut,
} from "@erbium/ui/components/menu";

export default function ContextMenuShortcutsExample() {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
        <span className="hidden pointer-fine:inline-block">
          Right click here
        </span>
        <span className="hidden pointer-coarse:inline-block">
          Long press here
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <MenuList>
          <MenuGroup>
            <MenuItem>
              Back
              <MenuShortcut hotkey="Mod+[" />
            </MenuItem>
            <MenuItem disabled>
              Forward
              <MenuShortcut hotkey="Mod+]" />
            </MenuItem>
            <MenuItem>
              Reload
              <MenuShortcut hotkey="Mod+R" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem>
              Save
              <MenuShortcut hotkey="Mod+S" />
            </MenuItem>
            <MenuItem>
              Save As...
              <MenuShortcut hotkey="Mod+Shift+S" />
            </MenuItem>
          </MenuGroup>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
