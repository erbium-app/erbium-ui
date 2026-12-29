import { FieldGroup } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Schema } from "effect";

const Workspace = Schema.Struct({
  slug: Schema.String.check(
    Schema.makeFilter((value) =>
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)
        ? undefined
        : "Enter a workspace ID that starts and ends with a letter or number."
    )
  ),
});

export default function InputSlugExample() {
  const form = useAppForm({
    defaultValues: { slug: "" },
    validators: { onDynamic: Schema.toStandardSchemaV1(Workspace) },
  });

  return (
    <Form form={form} className="w-full max-w-sm">
      <FieldGroup>
        <form.AppField name="slug">
          {(field) => (
            <field.SlugField
              label="Workspace ID"
              description="Spaces become hyphens as you type."
              placeholder="design-team"
              required
            />
          )}
        </form.AppField>
        <form.SubmitButton successLabel="Valid ID">Check ID</form.SubmitButton>
      </FieldGroup>
    </Form>
  );
}
