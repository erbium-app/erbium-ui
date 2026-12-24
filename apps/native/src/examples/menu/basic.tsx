import { Button } from "@erbium/ui-native/components/button";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@erbium/ui-native/components/menu";

const Example = () => (
  <Menu>
    <MenuTrigger
      render={
        <Button className="self-center" variant="outline">
          File
        </Button>
      }
    />
    <MenuContent>
      <MenuGroup>
        <MenuLabel>File</MenuLabel>
        <MenuItem>
          <Icon name="pencil" />
          Rename
        </MenuItem>
        <MenuCheckboxItem defaultChecked>Autosave</MenuCheckboxItem>
        <MenuSub>
          <MenuSubTrigger>Export</MenuSubTrigger>
          <MenuSubContent>
            <MenuItem>PDF</MenuItem>
            <MenuItem>Image</MenuItem>
          </MenuSubContent>
        </MenuSub>
      </MenuGroup>
      <MenuSeparator />
      <MenuItem variant="error">
        <Icon name="trash" />
        Delete
      </MenuItem>
    </MenuContent>
  </Menu>
);

export default Example;
