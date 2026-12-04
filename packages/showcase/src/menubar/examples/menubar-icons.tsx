import { Icon } from "@erbium/ui/components/icon";
import {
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

export default function MenubarIconsExample() {
  return (
    <Menubar className="w-72">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuItem>
              <Icon name="file-01" />
              New File <MenuShortcut hotkey="Mod+N" />
            </MenuItem>
            <MenuItem>
              <Icon name="folder-01" />
              Open Folder
            </MenuItem>
            <MenuSeparator />
            <MenuItem>
              <Icon name="save" />
              Save <MenuShortcut hotkey="Mod+S" />
            </MenuItem>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>More</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuGroup>
              <MenuItem>
                <Icon name="settings-01" />
                Settings
              </MenuItem>
              <MenuItem>
                <Icon name="help-circle" />
                Help
              </MenuItem>
              <MenuSeparator />
              <MenuItem variant="error">
                <Icon name="trash" />
                Delete
              </MenuItem>
            </MenuGroup>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
