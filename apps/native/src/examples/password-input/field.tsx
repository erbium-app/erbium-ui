import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@erbium/ui-native/components/field";
import { PasswordInput } from "@erbium/ui-native/components/password-input";
import * as React from "react";

const Example = () => {
  const [password, setPassword] = React.useState("1234");

  return (
    <Field invalid={password !== "" && password.length < 8} required>
      <FieldLabel>New password</FieldLabel>
      <PasswordInput
        autoComplete="new-password"
        onValueChange={setPassword}
        value={password}
      />
      <FieldDescription>At least eight characters.</FieldDescription>
      <FieldError>Use at least eight characters.</FieldError>
    </Field>
  );
};

export default Example;
