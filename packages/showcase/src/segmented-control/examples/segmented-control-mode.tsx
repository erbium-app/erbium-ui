import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui/components/segmented-control";

export default function SegmentedControlModeExample() {
  return (
    <SegmentedControl
      render={<ToggleGroup aria-label="Drawing mode" defaultValue={["draw"]} />}
    >
      <SegmentedControlItem render={<Toggle value="draw" />}>
        Draw
      </SegmentedControlItem>
      <SegmentedControlItem render={<Toggle value="erase" />}>
        Erase
      </SegmentedControlItem>
      <SegmentedControlItem render={<Toggle value="select" />}>
        Select
      </SegmentedControlItem>
    </SegmentedControl>
  );
}
