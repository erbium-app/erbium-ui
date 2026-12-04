import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import {
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";

export default function DropdownMenuSubmenuExample() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Open
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <MenuList>
          <MenuGroup>
            <MenuItem>Team</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Invite users</MenuSubTrigger>
              <MenuSubContent>
                <MenuList>
                  <MenuItem>Email</MenuItem>
                  <MenuItem>Message</MenuItem>
                  <MenuSub>
                    <MenuSubTrigger>More options</MenuSubTrigger>
                    <MenuSubContent>
                      <MenuList>
                        <MenuItem>Calendly</MenuItem>
                        <MenuItem>Slack</MenuItem>
                        <MenuSeparator />
                        <MenuItem>Webhook</MenuItem>
                      </MenuList>
                    </MenuSubContent>
                  </MenuSub>
                  <MenuSeparator />
                  <MenuItem>Advanced...</MenuItem>
                </MenuList>
              </MenuSubContent>
            </MenuSub>
            <MenuItem>
              New Team
              <MenuShortcut hotkey="Mod+T" />
            </MenuItem>
          </MenuGroup>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
