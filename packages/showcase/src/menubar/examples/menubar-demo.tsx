import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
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

export default function MenubarExample() {
  return (
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuItem>
              New Tab <MenuShortcut hotkey="Mod+T" />
            </MenuItem>
            <MenuItem>
              New Window <MenuShortcut hotkey="Mod+N" />
            </MenuItem>
            <MenuItem disabled>New Incognito Window</MenuItem>
            <MenuSeparator />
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
                  <MenuItem>Search the web</MenuItem>
                  <MenuSeparator />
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
      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuGroup>
              <MenuCheckboxItem>Always Show Bookmarks Bar</MenuCheckboxItem>
              <MenuCheckboxItem checked>Always Show Full URLs</MenuCheckboxItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuItem>
              Reload <MenuShortcut hotkey="Mod+R" />
            </MenuItem>
            <MenuItem disabled>
              Force Reload <MenuShortcut hotkey="Mod+Shift+R" />
            </MenuItem>
            <MenuSeparator />
            <MenuItem>Toggle Fullscreen</MenuItem>
            <MenuSeparator />
            <MenuItem>Hide Sidebar</MenuItem>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Profiles</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuRadioGroup value="benoit">
              <MenuRadioItem value="andy">Andy</MenuRadioItem>
              <MenuRadioItem value="benoit">Benoit</MenuRadioItem>
              <MenuRadioItem value="Luis">Luis</MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuItem>Edit...</MenuItem>
            <MenuSeparator />
            <MenuItem>Add Profile...</MenuItem>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
