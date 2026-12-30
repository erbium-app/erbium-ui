import { Button } from "@erbium/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@erbium/ui/components/card";
import { FieldGroup } from "@erbium/ui/components/field";
import { Form, useAppForm } from "@erbium/ui/components/form";
import { Icon } from "@erbium/ui/components/icon";
import { Effect, Schema } from "effect";
import { useState } from "react";

import { isExampleEmail } from "#lib/email-validation";

const Request = Schema.Struct({
  email: Schema.String.check(
    Schema.makeFilter((value) =>
      isExampleEmail(value) ? undefined : "Enter a valid email address."
    )
  ),
});

/** Moves focus to the new heading, so the change of view is announced. */
const focusHeading = (heading: HTMLHeadingElement | null) => {
  heading?.focus();
};

/** Stands in for the request that emails the link. */
const sendLink = async () => {
  await Effect.runPromise(Effect.sleep("450 millis"));
};

const CheckInbox = ({
  email,
  onBack,
}: {
  email: string;
  onBack: () => void;
}) => (
  <Card className="w-full max-w-md">
    <CardHeader className="justify-items-center text-center">
      <Icon name="mail-check" className="size-6 text-muted-foreground" />
      <h2
        ref={focusHeading}
        tabIndex={-1}
        className="text-subtitle outline-none"
      >
        Check your email
      </h2>
      {/* The same words for a known and an unknown address, so nobody can test who has an account. */}
      <CardDescription>
        If {email} has an account, a link to reset the password is on its way.
      </CardDescription>
    </CardHeader>
    <CardContent className="flex flex-col gap-related">
      <Button variant="outline" successLabel="Sent" onClick={sendLink}>
        Send again
      </Button>
      <Button variant="ghost" onClick={onBack}>
        Use another email
      </Button>
    </CardContent>
  </Card>
);

export default function FormForgotPasswordExample() {
  const [sentTo, setSentTo] = useState<string>();

  const form = useAppForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      await sendLink();
      setSentTo(value.email);
    },
    validators: { onDynamic: Schema.toStandardSchemaV1(Request) },
  });

  if (sentTo !== undefined) {
    return (
      <CheckInbox
        email={sentTo}
        onBack={() => {
          setSentTo(undefined);
          form.reset();
        }}
      />
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <h2 className="text-subtitle">Reset your password</h2>
        <CardDescription>
          Enter your email and we will send you a link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form form={form}>
          <FieldGroup>
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  label="Email"
                  type="email"
                  autoComplete="username"
                  required
                />
              )}
            </form.AppField>
            <form.SubmitButton>Send link</form.SubmitButton>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  );
}
