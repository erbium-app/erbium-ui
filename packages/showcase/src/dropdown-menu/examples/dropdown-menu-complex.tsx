import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import { Icon } from "@erbium/ui/components/icon";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function DropdownMenuComplexExample() {
  const [notifications, setNotifications] = React.useState({
    email: true,
    push: true,
    sms: false,
  });

  const [theme, setTheme] = React.useState("light");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Complex Menu
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-44">
        <MenuList>
          <MenuGroup>
            <MenuLabel>File</MenuLabel>
            <MenuItem>
              <Icon name="file-01" />
              New File
              <MenuShortcut hotkey="Mod+N" />
            </MenuItem>
            <MenuItem>
              <Icon name="folder-01" />
              New Folder
              <MenuShortcut hotkey="Mod+Shift+N" />
            </MenuItem>
            <MenuSub>
              <MenuSubTrigger>
                <Icon name="folder-open" />
                Open Recent
              </MenuSubTrigger>
              <MenuSubContent>
                <MenuList>
                  <MenuGroup>
                    <MenuLabel>Recent Projects</MenuLabel>
                    <MenuItem>
                      <Icon name="file-code" />
                      Project Alpha
                    </MenuItem>
                    <MenuItem>
                      <Icon name="file-code" />
                      Project Beta
                    </MenuItem>
                    <MenuSub>
                      <MenuSubTrigger>
                        <Icon name="more-horizontal" />
                        More Projects
                      </MenuSubTrigger>
                      <MenuSubContent>
                        <MenuList>
                          <MenuItem>
                            <Icon name="file-code" />
                            Project Gamma
                          </MenuItem>
                          <MenuItem>
                            <Icon name="file-code" />
                            Project Delta
                          </MenuItem>
                        </MenuList>
                      </MenuSubContent>
                    </MenuSub>
                  </MenuGroup>
                  <MenuSeparator />
                  <MenuGroup>
                    <MenuItem>
                      <Icon name="folder-search" />
                      Browse...
                    </MenuItem>
                  </MenuGroup>
                </MenuList>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuItem>
              <Icon name="save" />
              Save
              <MenuShortcut hotkey="Mod+S" />
            </MenuItem>
            <MenuItem>
              <Icon name="download-01" />
              Export
              <MenuShortcut hotkey="Mod+Shift+E" />
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuLabel>View</MenuLabel>
            <MenuCheckboxItem
              checked={notifications.email}
              onCheckedChange={(checked) => {
                setNotifications({ ...notifications, email: checked });
              }}
            >
              <Icon name="eye" />
              Show Sidebar
            </MenuCheckboxItem>
            <MenuCheckboxItem
              checked={notifications.sms}
              onCheckedChange={(checked) => {
                setNotifications({ ...notifications, sms: checked });
              }}
            >
              <Icon name="layout-01" />
              Show Status Bar
            </MenuCheckboxItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuLabel>Theme</MenuLabel>
            <MenuRadioGroup value={theme} onValueChange={setTheme}>
              <MenuRadioItem value="light">
                <Icon name="sun-03" />
                Light
              </MenuRadioItem>
              <MenuRadioItem value="dark">
                <Icon name="moon-02" />
                Dark
              </MenuRadioItem>
            </MenuRadioGroup>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuLabel>Account</MenuLabel>
            <MenuItem>
              <Icon name="user" />
              Profile
              <MenuShortcut hotkey="Mod+Shift+P" />
            </MenuItem>
            <MenuItem>
              <Icon name="credit-card" />
              Billing
            </MenuItem>
            <MenuSub>
              <MenuSubTrigger>
                <Icon name="settings-01" />
                Settings
              </MenuSubTrigger>
              <MenuSubContent>
                <MenuList>
                  <MenuGroup>
                    <MenuLabel>Preferences</MenuLabel>
                    <MenuItem>
                      <Icon name="keyboard" />
                      Keyboard Shortcuts
                    </MenuItem>
                    <MenuItem>
                      <Icon name="languages" />
                      Language
                    </MenuItem>
                    <MenuSub>
                      <MenuSubTrigger>
                        <Icon name="bell" />
                        Notifications
                      </MenuSubTrigger>
                      <MenuSubContent>
                        <MenuList>
                          <MenuGroup>
                            <MenuLabel>Notification Types</MenuLabel>
                            <MenuCheckboxItem
                              checked={notifications.push}
                              onCheckedChange={(checked) => {
                                setNotifications({
                                  ...notifications,
                                  push: checked,
                                });
                              }}
                            >
                              <Icon name="bell" />
                              Push Notifications
                            </MenuCheckboxItem>
                            <MenuCheckboxItem
                              checked={notifications.email}
                              onCheckedChange={(checked) => {
                                setNotifications({
                                  ...notifications,
                                  email: checked,
                                });
                              }}
                            >
                              <Icon name="mail-01" />
                              Email Notifications
                            </MenuCheckboxItem>
                          </MenuGroup>
                        </MenuList>
                      </MenuSubContent>
                    </MenuSub>
                  </MenuGroup>
                  <MenuSeparator />
                  <MenuGroup>
                    <MenuItem>
                      <Icon name="shield-01" />
                      Privacy & Security
                    </MenuItem>
                  </MenuGroup>
                </MenuList>
              </MenuSubContent>
            </MenuSub>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem>
              <Icon name="help-circle" />
              Help & Support
            </MenuItem>
            <MenuItem>
              <Icon name="file-text" />
              Documentation
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem variant="error">
              <Icon name="log-out" />
              Sign Out
              <MenuShortcut hotkey="Mod+Shift+Q" />
            </MenuItem>
          </MenuGroup>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
