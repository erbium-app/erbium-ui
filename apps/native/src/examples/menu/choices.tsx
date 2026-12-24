import { Button } from "@erbium/ui-native/components/button";
import {
  Menu,
  MenuContent,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@erbium/ui-native/components/menu";

const Example = () => (
  <Menu>
    <MenuTrigger
      render={
        <Button className="self-center" variant="outline">
          Sort
        </Button>
      }
    />
    <MenuContent>
      <MenuLabel>Sort by</MenuLabel>
      <MenuRadioGroup defaultValue="name">
        <MenuRadioItem value="name">Name</MenuRadioItem>
        <MenuRadioItem value="date">Date</MenuRadioItem>
        <MenuRadioItem value="size">Size</MenuRadioItem>
      </MenuRadioGroup>
    </MenuContent>
  </Menu>
);

export default Example;
