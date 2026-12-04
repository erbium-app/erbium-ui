import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@erbium/ui/components/avatar";
import { Button } from "@erbium/ui/components/button";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";

export default function AvatarDropdownExample() {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button variant="ghost" size="icon-lg" className="rounded-avatar" />
        }
      >
        <Avatar>
          <AvatarImage
            src="https://images.pexels.com/photos/1681010/pexels-photo-1681010.jpeg?auto=compress&cs=tinysrgb&w=256&h=256&fit=crop"
            alt="John Doe"
          />
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      </MenuTrigger>
      <MenuContent className="w-32">
        <MenuList>
          <MenuGroup>
            <MenuItem>Profile</MenuItem>
            <MenuItem>Billing</MenuItem>
            <MenuItem>Settings</MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem variant="error">Log out</MenuItem>
          </MenuGroup>
        </MenuList>
      </MenuContent>
    </Menu>
  );
}
