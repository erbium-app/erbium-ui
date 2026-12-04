import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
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
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";

export default function ContextMenuSubmenuExample() {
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
            <CopyButton value="Erbium UI" render={<MenuItem />}>
              <CopyButtonIcon />
              <span>Copy</span>
              <MenuShortcut hotkey="Mod+C" />
            </CopyButton>
            <MenuItem>
              Cut
              <MenuShortcut hotkey="Mod+X" />
            </MenuItem>
          </MenuGroup>
          <MenuSub>
            <MenuSubTrigger>More Tools</MenuSubTrigger>
            <MenuSubContent>
              <MenuList>
                <MenuGroup>
                  <MenuItem>Save Page...</MenuItem>
                  <MenuItem>Create Shortcut...</MenuItem>
                  <MenuItem>Name Window...</MenuItem>
                </MenuGroup>
                <MenuSeparator />
                <MenuGroup>
                  <MenuItem>Developer Tools</MenuItem>
                </MenuGroup>
                <MenuSeparator />
                <MenuGroup>
                  <MenuItem variant="error">Delete</MenuItem>
                </MenuGroup>
              </MenuList>
            </MenuSubContent>
          </MenuSub>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
