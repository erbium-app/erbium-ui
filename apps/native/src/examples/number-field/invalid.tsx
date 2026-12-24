import {
  Field,
  FieldError,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@erbium/ui-native/components/number-field";
import * as React from "react";

const Example = () => {
  const [age, setAge] = React.useState<number | null>(12);

  return (
    <Field invalid={age === null || age < 18}>
      <FieldLabel>Age</FieldLabel>
      <NumberField allowOutOfRange min={18} onValueChange={setAge} value={age}>
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
      <FieldError>You need to be at least 18.</FieldError>
    </Field>
  );
};

export default Example;
