import { Toggle } from "@erbium-ui/react-native/toggle";
import { ToggleGroup } from "@erbium-ui/react-native/toggle-group";
import { Icon } from "@erbium/ui-native/components/icon";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui-native/components/segmented-control";

const Example = () => (
  <SegmentedControl
    aria-label="Drawing mode"
    className="self-center"
    render={<ToggleGroup defaultValue={["draw"]} />}
  >
    <SegmentedControlItem render={<Toggle value="draw" />}>
      <Icon name="pencil" />
      Draw
    </SegmentedControlItem>
    <SegmentedControlItem render={<Toggle value="erase" />}>
      <Icon name="delete-02" />
      Erase
    </SegmentedControlItem>
  </SegmentedControl>
);

export default Example;
