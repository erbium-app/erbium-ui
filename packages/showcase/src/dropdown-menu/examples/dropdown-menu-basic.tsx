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
} from "@erbium/ui/components/menu";

export default function DropdownMenuBasicExample() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Open
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <MenuList>
          <MenuGroup>
            <MenuLabel>My Account</MenuLabel>
            <MenuItem>Profile</MenuItem>
            <MenuItem>Billing</MenuItem>
            <MenuItem>Settings</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem>GitHub</MenuItem>
          <MenuItem>Support</MenuItem>
          <MenuItem disabled>API</MenuItem>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
