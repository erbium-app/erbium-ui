import {
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuShortcut,
} from "@erbium/ui/components/menu";
import {
  Menubar,
  MenubarContent,
  MenubarMenu,
  MenubarTrigger,
} from "@erbium/ui/components/menubar";

export default function MenubarCheckboxExample() {
  return (
    <Menubar className="w-72">
      <MenubarMenu>
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent className="w-64">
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
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Format</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuGroup>
              <MenuCheckboxItem checked>Strikethrough</MenuCheckboxItem>
              <MenuCheckboxItem>Code</MenuCheckboxItem>
              <MenuCheckboxItem>Superscript</MenuCheckboxItem>
            </MenuGroup>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
