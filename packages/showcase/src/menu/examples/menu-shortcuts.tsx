import { Button } from "@erbium/ui/components/button";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@erbium/ui/components/menu";

export default function MenuShortcutsExample() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Open</MenuTrigger>
      <MenuContent>
        <MenuList>
          <MenuGroup>
            <MenuLabel>My Account</MenuLabel>
            <MenuItem>
              Profile
              <MenuShortcut hotkey="Mod+Shift+P" />
            </MenuItem>
            <MenuItem>
              Billing
              <MenuShortcut hotkey="Mod+B" />
            </MenuItem>
            <MenuItem>
              Settings
              <MenuShortcut hotkey="Mod+S" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem>
            Log out
            <MenuShortcut hotkey="Mod+Shift+Q" />
          </MenuItem>
        </MenuList>
      </MenuContent>
    </Menu>
  );
}
