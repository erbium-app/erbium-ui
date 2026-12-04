import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import {
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuSeparator,
  MenuShortcut,
} from "@erbium/ui/components/menu";

export default function DropdownMenuShortcutsExample() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Open
      </DropdownMenuTrigger>
      <DropdownMenuContent>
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
