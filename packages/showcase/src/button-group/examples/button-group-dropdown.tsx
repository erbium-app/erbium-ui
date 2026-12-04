import { CopyButton, CopyButtonIcon } from "@erbium/ui/blocks/copy-button";
import { Button } from "@erbium/ui/components/button";
import { ButtonGroup } from "@erbium/ui/components/button-group";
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
import { RotatingChevron } from "@erbium/ui/components/stateful-icon";

export default function ButtonGroupDropdownExample() {
  return (
    <ButtonGroup>
      <Button variant="outline">Follow</Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline">
              <RotatingChevron />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="[--radius:1rem]">
          <MenuList>
            <MenuGroup>
              <MenuItem>
                <Icon name="volume-off" />
                Mute Conversation
              </MenuItem>
              <MenuItem>
                <Icon name="check" />
                Mark as Read
              </MenuItem>
              <MenuItem>
                <Icon name="alert-01" />
                Report Conversation
              </MenuItem>
              <MenuItem>
                <Icon name="user-round-x" />
                Block User
              </MenuItem>
              <MenuItem>
                <Icon name="share-01" />
                Share Conversation
              </MenuItem>
              <CopyButton value="Conversation with Alex" render={<MenuItem />}>
                <CopyButtonIcon />
                <span>Copy Conversation</span>
              </CopyButton>
            </MenuGroup>
            <MenuSeparator />
            <MenuGroup>
              <MenuItem variant="error">
                <Icon name="trash" />
                Delete Conversation
              </MenuItem>
            </MenuGroup>
          </MenuList>
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}
