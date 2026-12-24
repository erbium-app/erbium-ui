import { Icon } from "@erbium/ui-native/components/icon";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@erbium/ui-native/components/toggle-group";

const Example = () => (
  <ToggleGroup
    className="self-center"
    defaultValue={["bold"]}
    multiple
    size="icon"
  >
    <ToggleGroupItem aria-label="Bold" value="bold">
      <Icon name="bold" />
    </ToggleGroupItem>
    <ToggleGroupItem aria-label="Italic" value="italic">
      <Icon name="italic" />
    </ToggleGroupItem>
    <ToggleGroupItem aria-label="Underline" value="underline">
      <Icon name="underline" />
    </ToggleGroupItem>
  </ToggleGroup>
);

export default Example;
