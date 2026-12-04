import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import {
  MenuCheckboxItem,
  MenuGroup,
  MenuLabel,
  MenuList,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function DropdownMenuCheckboxesExample() {
  const [showStatusBar, setShowStatusBar] = React.useState(true);
  const [showActivityBar, setShowActivityBar] = React.useState(false);
  const [showPanel, setShowPanel] = React.useState(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" />}>
        Open
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-40">
        <MenuList>
          <MenuGroup>
            <MenuLabel>Appearance</MenuLabel>
            <MenuCheckboxItem
              checked={showStatusBar ?? false}
              onCheckedChange={setShowStatusBar}
            >
              Status Bar
            </MenuCheckboxItem>
            <MenuCheckboxItem
              checked={showActivityBar}
              onCheckedChange={setShowActivityBar}
              disabled
            >
              Activity Bar
            </MenuCheckboxItem>
            <MenuCheckboxItem
              checked={showPanel}
              onCheckedChange={setShowPanel}
            >
              Panel
            </MenuCheckboxItem>
          </MenuGroup>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
