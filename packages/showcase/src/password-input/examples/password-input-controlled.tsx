import { Checkbox } from "@erbium/ui/components/checkbox";
import { Field, FieldGroup, FieldLabel } from "@erbium/ui/components/field";
import { PasswordInput } from "@erbium/ui/components/password-input";
import { useState } from "react";

export default function PasswordInputControlledExample() {
  const [revealed, setRevealed] = useState(false);

  return (
    <FieldGroup className="max-w-sm">
      <Field>
        <FieldLabel>New password</FieldLabel>
        <PasswordInput
          autoComplete="new-password"
          revealed={revealed}
          onRevealedChange={setRevealed}
        />
      </Field>
      <Field>
        <FieldLabel>Confirm password</FieldLabel>
        <PasswordInput
          autoComplete="new-password"
          revealed={revealed}
          onRevealedChange={setRevealed}
        />
      </Field>
      <Field orientation="horizontal">
        <Checkbox
          checked={revealed}
          onCheckedChange={(checked) => {
            setRevealed(checked);
          }}
        />
        <FieldLabel>Show passwords</FieldLabel>
      </Field>
    </FieldGroup>
  );
}
