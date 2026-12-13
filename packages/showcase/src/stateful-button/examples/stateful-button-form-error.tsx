import { Form, useAppForm } from "@erbium/ui/components/form";
import { Effect, Schema } from "effect";
import { useId, useState } from "react";

import { isExampleEmail } from "#lib/email-validation";

const Subscription = Schema.toStandardSchemaV1(
  Schema.Struct({
    email: Schema.String.check(
      Schema.makeFilter((value) =>
        isExampleEmail(value) ? undefined : "Enter a valid email address."
      )
    ),
  })
);

export default function StatefulButtonFormErrorExample() {
  const messageId = useId();
  const [message, setMessage] = useState("");

  const form = useAppForm({
    defaultValues: { email: "" },
    onSubmit: async () => {
      setMessage("");
      // Stands in for a request that fails.
      await Effect.runPromise(Effect.sleep("1200 millis"));
      setMessage("Couldn’t subscribe. Try again in a moment.");
      throw new Error("The newsletter service did not respond.");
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
      <form.SubmitButton
        aria-describedby={messageId}
        errorLabel="Not subscribed"
      >
        Subscribe
      </form.SubmitButton>
      <p id={messageId} className="text-caption text-muted-foreground">
        {message}
      </p>
    </Form>
  );
}
