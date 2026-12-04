import { Button } from "@erbium/ui/components/button";
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function MenuRadioGroupExample() {
  const [position, setPosition] = React.useState("bottom");

  return (
    <Menu>
      <MenuTrigger render={<Button variant="outline">Open</Button>} />
      <MenuContent className="w-56">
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
      </MenuContent>
    </Menu>
  );
}
