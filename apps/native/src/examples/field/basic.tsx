import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { Input } from "@erbium/ui-native/components/input";

const Example = () => (
  <FieldGroup>
    <Field required>
      <FieldLabel>Email</FieldLabel>
      <Input
        autoCapitalize="none"
        inputMode="email"
        placeholder="ada@example.com"
      />
      <FieldDescription>We only write about your account.</FieldDescription>
    </Field>
    <Field invalid>
      <FieldLabel>Password</FieldLabel>
      <Input defaultValue="1234" secureTextEntry />
      <FieldError>Use at least eight characters.</FieldError>
    </Field>
  </FieldGroup>
);

export default Example;
