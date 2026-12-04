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
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@erbium/ui/components/menu";

export default function MenuExample() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline">Open</Button>} />
      <MenuContent className="w-56" align="start">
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
            <MenuItem>
              Keyboard shortcuts
              <MenuShortcut hotkey="Mod+K" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem>Team</MenuItem>
            <MenuSub>
              <MenuSubTrigger>Invite users</MenuSubTrigger>
              <MenuSubContent>
                <MenuList>
                  <MenuItem>Email</MenuItem>
                  <MenuItem>Message</MenuItem>
                  <MenuSeparator />
                  <MenuItem>More...</MenuItem>
                </MenuList>
              </MenuSubContent>
            </MenuSub>
            <MenuItem>
              New Team
              <MenuShortcut hotkey="Mod+T" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem>GitHub</MenuItem>
          <MenuItem>Support</MenuItem>
          <MenuItem disabled>API</MenuItem>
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
