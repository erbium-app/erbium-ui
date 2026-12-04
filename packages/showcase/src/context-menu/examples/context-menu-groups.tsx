import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import {
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSeparator,
  MenuShortcut,
} from "@erbium/ui/components/menu";

export default function ContextMenuGroupsExample() {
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
            <MenuLabel>File</MenuLabel>
            <MenuItem>
              New File
              <MenuShortcut hotkey="Mod+N" />
            </MenuItem>
            <MenuItem>
              Open File
              <MenuShortcut hotkey="Mod+O" />
            </MenuItem>
            <MenuItem>
              Save
              <MenuShortcut hotkey="Mod+S" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuLabel>Edit</MenuLabel>
            <MenuItem>
              Undo
              <MenuShortcut hotkey="Mod+Z" />
            </MenuItem>
            <MenuItem>
              Redo
              <MenuShortcut hotkey="Mod+Shift+Z" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem>
              Cut
              <MenuShortcut hotkey="Mod+X" />
            </MenuItem>
            <CopyButton value="Erbium UI" render={<MenuItem />}>
              <CopyButtonIcon />
              <span>Copy</span>
              <MenuShortcut hotkey="Mod+C" />
            </CopyButton>
            <MenuItem>
              Paste
              <MenuShortcut hotkey="Mod+V" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem variant="error">
              Delete
              <MenuShortcut hotkey="Backspace" />
            </MenuItem>
          </MenuGroup>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
