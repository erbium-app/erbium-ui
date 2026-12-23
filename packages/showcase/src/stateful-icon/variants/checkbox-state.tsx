import { Checkbox } from "@erbium/ui/components/checkbox";
import { Field, FieldLabel } from "@erbium/ui/components/field";
import { useState } from "react";

export default function CheckboxStateExample() {
  const [checked, setChecked] = useState(false);

  return (
    <div className="grid gap-group">
      <Field orientation="horizontal">
        <Checkbox checked={checked} onCheckedChange={setChecked} />
        <FieldLabel>Show details</FieldLabel>
      </Field>
      <Field orientation="horizontal">
        <Checkbox indeterminate />
        <FieldLabel>Mixed selection</FieldLabel>
      </Field>
    </div>
  );
}
