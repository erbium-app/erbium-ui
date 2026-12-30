import { FieldGroup } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Effect } from "effect";

export default function FormServerErrorExample() {
  const form = useAppForm({
    defaultValues: { email: "sam@example.com", password: "" },
    validators: {
      // Stands in for the request that signs in. What it returns belongs to the whole form.
      onSubmitAsync: async ({ value }) => {
        await Effect.runPromise(Effect.sleep("450 millis"));

        return value.password === "password"
          ? undefined
          : "The email or password is wrong. Try “password”.";
      },
    },
  });

  return (
    <Form form={form} className="w-full max-w-sm">
      <FieldGroup>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              label="Email"
              type="email"
              autoComplete="username"
            />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => <field.PasswordField label="Password" />}
        </form.AppField>
        <form.FormError />
        <form.SubmitButton successLabel="Signed in">Sign in</form.SubmitButton>
      </FieldGroup>
    </Form>
  );
}
