import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuLabel,
  MenuList,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function MenuCheckboxesIconsExample() {
  const [notifications, setNotifications] = React.useState({
    email: true,
    push: true,
    sms: false,
  });

  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>
        Notifications
      </MenuTrigger>
      <MenuContent className="w-48">
        <MenuList>
          <MenuGroup>
            <MenuLabel>Notification Preferences</MenuLabel>
            <MenuCheckboxItem
              checked={notifications.email}
              onCheckedChange={(checked) => {
                setNotifications({ ...notifications, email: checked });
              }}
            >
              <Icon name="mail-01" />
              Email notifications
            </MenuCheckboxItem>
            <MenuCheckboxItem
              checked={notifications.sms}
              onCheckedChange={(checked) => {
                setNotifications({ ...notifications, sms: checked });
              }}
            >
              <Icon name="message-square" />
              SMS notifications
            </MenuCheckboxItem>
            <MenuCheckboxItem
              checked={notifications.push}
              onCheckedChange={(checked) => {
                setNotifications({ ...notifications, push: checked });
              }}
            >
              <Icon name="bell" />
              Push notifications
            </MenuCheckboxItem>
          </MenuGroup>
        </MenuList>
      </MenuContent>
    </Menu>
  );
}
