import { Form, useAppForm } from "@erbium/ui/components/form";
import { Effect, Schema } from "effect";

import { isExampleEmail } from "../../lib/email-validation";

const Subscription = Schema.toStandardSchemaV1(
  Schema.Struct({
    email: Schema.String.check(
      Schema.makeFilter((value) =>
        isExampleEmail(value) ? undefined : "Enter a valid email address."
      )
    ),
  })
);

export default function StatefulButtonFormExample() {
  const form = useAppForm({
    defaultValues: { email: "" },
    onSubmit: async () => {
      // Stands in for the request that subscribes the address.
      await Effect.runPromise(Effect.sleep("1200 millis"));
    },
    validators: { onDynamic: Subscription },
  });

  return (
    <Form form={form} className="flex w-80 flex-col gap-group">
      <form.AppField name="email">
        {(field) => (
          <field.TextField
            label="Email"
            required
            type="email"
            autoComplete="email"
          />
        )}
      </form.AppField>
      <form.SubmitButton successLabel="Subscribed">Subscribe</form.SubmitButton>
    </Form>
  );
}
