import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuList,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";

export default function MenuErrorExample() {
  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline" />}>Actions</MenuTrigger>
      <MenuContent>
        <MenuList>
          <MenuGroup>
            <MenuItem>
              <Icon name="pencil" />
              Edit
            </MenuItem>
            <MenuItem>
              <Icon name="share-01" />
              Share
            </MenuItem>
          </MenuGroup>
          <MenuSeparator />
          <MenuGroup>
            <MenuItem variant="error">
              <Icon name="trash" />
              Delete
            </MenuItem>
          </MenuGroup>
        </MenuList>
      </MenuContent>
    </Menu>
  );
}
