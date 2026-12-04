import { Button } from "@erbium/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@erbium/ui/components/dropdown-menu";
import {
  MenuGroup,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function DropdownMenuRadioGroupExample() {
  const [position, setPosition] = React.useState("bottom");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline">Open</Button>} />
      <DropdownMenuContent className="w-56">
        <MenuList>
          <MenuGroup>
            <MenuLabel>Panel Position</MenuLabel>
          </MenuGroup>
          <MenuSeparator />
          <MenuRadioGroup value={position} onValueChange={setPosition}>
            <MenuRadioItem value="top">Top</MenuRadioItem>
            <MenuRadioItem value="bottom">Bottom</MenuRadioItem>
            <MenuRadioItem value="right">Right</MenuRadioItem>
          </MenuRadioGroup>
        </MenuList>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
