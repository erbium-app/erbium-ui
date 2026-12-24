import { Radio, RadioGroup } from "@erbium-ui/react-native/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui-native/components/segmented-control";

const Example = () => (
  <SegmentedControl
    aria-label="Billing period"
    className="self-center"
    render={<RadioGroup defaultValue="monthly" />}
  >
    <SegmentedControlItem render={<Radio.Root value="monthly" />}>
      Monthly
    </SegmentedControlItem>
    <SegmentedControlItem render={<Radio.Root value="yearly" />}>
      Yearly
    </SegmentedControlItem>
    <SegmentedControlItem render={<Radio.Root value="lifetime" />}>
      Lifetime
    </SegmentedControlItem>
  </SegmentedControl>
);

export default Example;
