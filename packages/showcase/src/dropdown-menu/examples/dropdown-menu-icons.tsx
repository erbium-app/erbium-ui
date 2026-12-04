import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import { Icon } from "@erbium/ui/components/icon";
import { MenuItem, MenuList, MenuSeparator } from "@erbium/ui/components/menu";

export default function DropdownMenuIconsExample() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Open
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <MenuList>
          <MenuItem>
            <Icon name="user" />
            Profile
          </MenuItem>
          <MenuItem>
            <Icon name="credit-card" />
            Billing
          </MenuItem>
          <MenuItem>
            <Icon name="settings-01" />
            Settings
          </MenuItem>
          <MenuSeparator />
          <MenuItem variant="error">
            <Icon name="log-out" />
            Log out
          </MenuItem>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
