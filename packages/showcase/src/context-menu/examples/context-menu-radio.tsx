import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
} from "@erbium/ui/components/context-menu";
import { Icon } from "@erbium/ui/components/icon";
import {
  MenuGroup,
  MenuLabel,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from "@erbium/ui/components/menu";
import * as React from "react";

export default function ContextMenuRadioExample() {
  const [user, setUser] = React.useState("pedro");
  const [theme, setTheme] = React.useState("light");

  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex aspect-video w-full max-w-xs items-center justify-center rounded-xl border border-dashed bg-surface-panel text-caption">
        <span className="hidden pointer-fine:inline-block">
          Right click here
        </span>
        <span className="hidden pointer-coarse:inline-block">
          Long press here
        </span>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <MenuList>
          <MenuGroup>
            <MenuLabel>People</MenuLabel>
            <MenuRadioGroup value={user} onValueChange={setUser}>
              <MenuRadioItem value="pedro">Pedro Duarte</MenuRadioItem>
              <MenuRadioItem value="colm">Colm Tuite</MenuRadioItem>
            </MenuRadioGroup>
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
        </MenuList>
      </ContextMenuContent>
    </ContextMenu>
  );
}
