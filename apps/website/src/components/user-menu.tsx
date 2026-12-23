import { Avatar, AvatarFallback } from "@erbium/ui/components/avatar";
import { Icon } from "@erbium/ui/components/icon";
import { Link } from "@erbium/ui/components/link";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuLinkItem,
  MenuList,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import {
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarList,
} from "@erbium/ui/components/sidebar";
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";
import { toast } from "@erbium/ui/components/toast";

import { initialsOf } from "@/components/workspace-mark";
import type { User } from "@/workspaces/schema";

/** The personal menu at the bottom of the sidebar: personal settings and signing out. */
const UserMenu = ({ user }: { user: User }) => (
  <SidebarList>
    <SidebarItem>
      <Menu>
        <SidebarItemButton render={<MenuTrigger />} size="lg">
          <Avatar aria-hidden="true">
            <AvatarFallback>{initialsOf(user.name)}</AvatarFallback>
          </Avatar>
          <SidebarItemLabel className="ms-1">{user.name}</SidebarItemLabel>
          <RotatingChevron className="me-1" />
        </SidebarItemButton>
        <MenuContent align="start" side="top" className="min-w-60">
          <MenuList>
            <MenuGroup>
              <MenuLabel>{user.email}</MenuLabel>
              <MenuLinkItem
                render={<Link to="/settings/profile" />}
                closeOnClick
              >
                <Icon name="user" />
                Personal settings
              </MenuLinkItem>
            </MenuGroup>
            <MenuSeparator />
            <MenuGroup>
              <MenuItem
                onClick={() => {
                  toast.add({
                    description: "This demo keeps you signed in.",
                    id: "sign-out",
                    title: "Sign out",
                    type: "info",
                  });
                }}
              >
                <Icon name="log-out" />
                Sign out
              </MenuItem>
            </MenuGroup>
          </MenuList>
        </MenuContent>
      </Menu>
    </SidebarItem>
  </SidebarList>
);

export { UserMenu };
