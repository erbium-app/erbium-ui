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

export default function DropdownMenuErrorExample() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Actions
      </DropdownMenuTrigger>
      <DropdownMenuContent>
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
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
