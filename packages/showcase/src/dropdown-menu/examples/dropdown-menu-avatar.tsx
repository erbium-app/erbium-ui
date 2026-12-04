import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@erbium/ui/components/avatar";
import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import { Icon } from "@erbium/ui/components/icon";
import {
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
} from "@erbium/ui/components/menu";

export default function DropdownMenuAvatarExample() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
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
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <MenuList>
          <MenuGroup>
            <MenuItem>
              <Icon name="badge-check" />
              Account
            </MenuItem>
            <MenuItem>
              <Icon name="credit-card" />
              Billing
            </MenuItem>
            <MenuItem>
              <Icon name="bell" />
              Notifications
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem>
            <Icon name="log-out" />
            Sign Out
          </MenuItem>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
