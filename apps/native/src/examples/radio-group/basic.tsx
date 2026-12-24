import { FieldItem, FieldLabel } from "@erbium/ui-native/components/field";
import {
  RadioGroup,
  RadioGroupItem,
} from "@erbium/ui-native/components/radio-group";

const Example = () => (
  <RadioGroup aria-label="Plan" defaultValue="team">
    <FieldItem orientation="horizontal">
      <RadioGroupItem value="free" />
      <FieldLabel>Free</FieldLabel>
    </FieldItem>
    <FieldItem orientation="horizontal">
      <RadioGroupItem value="team" />
      <FieldLabel>Team</FieldLabel>
    </FieldItem>
  </RadioGroup>
);

export default Example;
