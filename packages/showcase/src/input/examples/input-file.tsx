import { Field, FieldLabel } from "@erbium/ui/components/field";
import { Input } from "@erbium/ui/components/input";

export default function InputFileExample() {
  return (
    <Field className="grid w-full max-w-sm items-center gap-related">
      <FieldLabel>Picture</FieldLabel>
      <Input type="file" />
    </Field>
  );
}
