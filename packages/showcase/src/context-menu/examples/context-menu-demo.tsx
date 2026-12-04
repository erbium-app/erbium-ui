import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";

export default function ContextMenuExample() {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-37.5 w-75 items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
        Right click here
      </ContextMenuTrigger>
      <ContextMenuContent className="w-52">
        <MenuList>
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
          <MenuSub>
            <MenuSubTrigger>More Tools</MenuSubTrigger>
            <MenuSubContent className="w-44">
              <MenuList>
                <MenuItem>Save Page...</MenuItem>
                <MenuItem>Create Shortcut...</MenuItem>
                <MenuItem>Name Window...</MenuItem>
                <MenuSeparator />
                <MenuItem>Developer Tools</MenuItem>
                <MenuSeparator />
                <MenuItem variant="error">Delete</MenuItem>
              </MenuList>
            </MenuSubContent>
          </MenuSub>
          <MenuSeparator />
          <MenuGroup>
            <MenuCheckboxItem checked>Show Bookmarks</MenuCheckboxItem>
            <MenuCheckboxItem>Show Full URLs</MenuCheckboxItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuRadioGroup value="pedro">
            <MenuLabel>People</MenuLabel>
            <MenuRadioItem value="pedro">Pedro Duarte</MenuRadioItem>
            <MenuRadioItem value="colm">Colm Tuite</MenuRadioItem>
          </MenuRadioGroup>
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
