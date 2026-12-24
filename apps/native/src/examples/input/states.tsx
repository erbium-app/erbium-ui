import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { Input } from "@erbium/ui-native/components/input";

const Example = () => (
  <FieldGroup>
    <Field invalid>
      <FieldLabel>Card number</FieldLabel>
      <Input defaultValue="4242 42" inputMode="numeric" />
      <FieldError>The number is too short.</FieldError>
    </Field>
    <Field disabled>
      <FieldLabel>Country</FieldLabel>
      <Input defaultValue="Portugal" />
    </Field>
  </FieldGroup>
);

export default Example;
