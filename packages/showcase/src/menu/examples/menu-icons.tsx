import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";

export default function MenuIconsExample() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Open</MenuTrigger>
      <MenuContent>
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
      </MenuContent>
    </Menu>
  );
}
