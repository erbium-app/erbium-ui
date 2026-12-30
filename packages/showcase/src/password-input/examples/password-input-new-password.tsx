import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@erbium/ui/components/field";
import { PasswordInput } from "@erbium/ui/components/password-input";
import { useState } from "react";

import { PasswordStrength } from "#lib/password-strength";

export default function PasswordInputNewPasswordExample() {
  const [password, setPassword] = useState("");

  return (
    <div className="flex w-full max-w-sm flex-col gap-related">
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput
          autoComplete="new-password"
          minLength={8}
          value={password}
          onValueChange={setPassword}
        />
        <FieldDescription>Use at least 8 characters.</FieldDescription>
      </Field>
      <PasswordStrength password={password} />
    </div>
  );
}
