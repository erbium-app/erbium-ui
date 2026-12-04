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
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function ButtonGroupExample() {
  const [label, setLabel] = React.useState("personal");

  return (
    <ButtonGroup>
      <ButtonGroup className="hidden sm:flex">
        <Button variant="outline" size="icon" aria-label="Go Back">
          <Icon name="arrow-left-01" />
        </Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="outline">Archive</Button>
        <Button variant="outline">Report</Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="outline">Snooze</Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="outline" size="icon" aria-label="More Options">
                <Icon name="more-horizontal" />
              </Button>
            }
          />
          <DropdownMenuContent align="end" className="w-52">
            <MenuList>
              <MenuGroup>
                <MenuItem>
                  <Icon name="mail-check" />
                  Mark as Read
                </MenuItem>
                <MenuItem>
                  <Icon name="archive" />
                  Archive
                </MenuItem>
              </MenuGroup>
              <MenuSeparator />
              <MenuGroup>
                <MenuItem>
                  <Icon name="clock-01" />
                  Snooze
                </MenuItem>
                <MenuItem>
                  <Icon name="calendar-plus" />
                  Add to Calendar
                </MenuItem>
                <MenuItem>
                  <Icon name="list-filter" />
                  Add to List
                </MenuItem>
                <MenuSub>
                  <MenuSubTrigger>
                    <Icon name="tag-01" />
                    Label As...
                  </MenuSubTrigger>
                  <MenuSubContent>
                    <MenuList>
                      <MenuRadioGroup value={label} onValueChange={setLabel}>
                        <MenuRadioItem value="personal">Personal</MenuRadioItem>
                        <MenuRadioItem value="work">Work</MenuRadioItem>
                        <MenuRadioItem value="other">Other</MenuRadioItem>
                      </MenuRadioGroup>
                    </MenuList>
                  </MenuSubContent>
                </MenuSub>
              </MenuGroup>
              <MenuSeparator />
              <MenuGroup>
                <MenuItem variant="error">
                  <Icon name="delete-02" />
                  Trash
                </MenuItem>
              </MenuGroup>
            </MenuList>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
    </ButtonGroup>
  );
}
