import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@erbium/ui-native/components/number-field";

const Example = () => (
  <NumberField className="w-40 self-center" defaultValue={2} max={10} min={0}>
    <NumberFieldGroup>
      <NumberFieldDecrement />
      <NumberFieldInput aria-label="Guests" />
      <NumberFieldIncrement />
    </NumberFieldGroup>
  </NumberField>
);

export default Example;
