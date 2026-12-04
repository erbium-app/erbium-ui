import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import {
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";
import {
  Menubar,
  MenubarContent,
  MenubarMenu,
  MenubarTrigger,
} from "@erbium/ui/components/menubar";

export default function MenubarSubmenuExample() {
  return (
    <Menubar className="w-72">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuSub>
              <MenuSubTrigger>Share</MenuSubTrigger>
              <MenuSubContent>
                <MenuList>
                  <MenuItem>Email link</MenuItem>
                  <MenuItem>Messages</MenuItem>
                  <MenuItem>Notes</MenuItem>
                </MenuList>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuItem>
              Print... <MenuShortcut hotkey="Mod+P" />
            </MenuItem>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuItem>
              Undo <MenuShortcut hotkey="Mod+Z" />
            </MenuItem>
            <MenuItem>
              Redo <MenuShortcut hotkey="Mod+Shift+Z" />
            </MenuItem>
            <MenuSeparator />
            <MenuSub>
              <MenuSubTrigger>Find</MenuSubTrigger>
              <MenuSubContent>
                <MenuList>
                  <MenuItem>Find...</MenuItem>
                  <MenuItem>Find Next</MenuItem>
                  <MenuItem>Find Previous</MenuItem>
                </MenuList>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuItem>Cut</MenuItem>
            <CopyButton value="Erbium UI" render={<MenuItem />}>
              <CopyButtonIcon />
              <span>Copy</span>
            </CopyButton>
            <MenuItem>Paste</MenuItem>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
