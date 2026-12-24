import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@erbium/ui-native/components/number-field";

const Example = () => (
  <FieldGroup>
    <Field>
      <FieldLabel>Price</FieldLabel>
      <NumberField
        defaultValue={1499.5}
        format={{ currency: "USD", style: "currency" }}
        min={0}
        step={0.5}
      >
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    </Field>
    <Field>
      <FieldLabel>Opacity</FieldLabel>
      <NumberField
        defaultValue={0.25}
        format={{ style: "percent" }}
        max={1}
        min={0}
        step={0.05}
      >
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    </Field>
    <Field>
      <FieldLabel>Budget</FieldLabel>
      <NumberField defaultValue={1_234_567} locale="en-IN" min={0}>
        <NumberFieldGroup>
          <NumberFieldInput className="text-start" />
        </NumberFieldGroup>
      </NumberField>
    </Field>
  </FieldGroup>
);

export default Example;
