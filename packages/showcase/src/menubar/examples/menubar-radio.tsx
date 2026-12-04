import { Icon } from "@erbium/ui/components/icon";
import {
  MenuItem,
  MenuList,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
} from "@erbium/ui/components/menu";
import {
  Menubar,
  MenubarContent,
  MenubarMenu,
  MenubarTrigger,
} from "@erbium/ui/components/menubar";
import * as React from "react";

export default function MenubarRadioExample() {
  const [user, setUser] = React.useState("benoit");
  const [theme, setTheme] = React.useState("light");

  return (
    <Menubar className="w-72">
      <MenubarMenu>
        <MenubarTrigger>Profiles</MenubarTrigger>
        <MenubarContent>
          <MenuList>
            <MenuRadioGroup value={user} onValueChange={setUser}>
              <MenuRadioItem value="andy">Andy</MenuRadioItem>
              <MenuRadioItem value="benoit">Benoit</MenuRadioItem>
              <MenuRadioItem value="luis">Luis</MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuItem>Edit...</MenuItem>
            <MenuItem>Add Profile...</MenuItem>
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Theme</MenubarTrigger>
        <MenubarContent>
          <MenuList>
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
          </MenuList>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
