import { Radio, RadioGroup } from "@erbium-ui/react-native/radio-group";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui-native/components/segmented-control";
import * as React from "react";

const Example = () => {
  const [plan, setPlan] = React.useState<string | null>(null);

  return (
    <Field invalid={plan === null} required>
      <FieldLabel>Plan</FieldLabel>
      <SegmentedControl
        className="w-full"
        render={<RadioGroup onValueChange={setPlan} value={plan} />}
      >
        <SegmentedControlItem
          className="flex-1"
          render={<Radio.Root value="starter" />}
        >
          Starter
        </SegmentedControlItem>
        <SegmentedControlItem
          className="flex-1"
          render={<Radio.Root value="team" />}
        >
          Team
        </SegmentedControlItem>
        <SegmentedControlItem
          className="flex-1"
          disabled
          render={<Radio.Root value="company" />}
        >
          Company
        </SegmentedControlItem>
      </SegmentedControl>
      <FieldDescription>You can change plans at any time.</FieldDescription>
      <FieldError>Choose a plan.</FieldError>
    </Field>
  );
};

export default Example;
