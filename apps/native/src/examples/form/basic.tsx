import { Form, useAppForm } from "@erbium/ui-native/components/form";

const required = (message: string) => ({
  onDynamic: ({ value }: { value: string }) =>
    value.trim() === "" ? message : undefined,
});

const Example = () => {
  const form = useAppForm({
    defaultValues: { message: "", name: "", terms: false, updates: true },
    onSubmit: async () => {
      // Stands in for the request that sends the form.
      // oxlint-disable-next-line promise/avoid-new -- it wraps a timer.
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 600);
      });
    },
  });

  return (
    <Form form={form}>
      <form.AppField name="name" validators={required("Enter your name.")}>
        {(field) => (
          <field.TextField autoComplete="name" label="Name" required />
        )}
      </form.AppField>
      <form.AppField name="message" validators={required("Write a message.")}>
        {(field) => (
          <field.TextareaField
            description="Tell us what you need help with."
            label="Message"
            required
          />
        )}
      </form.AppField>
      <form.AppField name="updates">
        {(field) => (
          <field.SwitchField
            description="A short email when something ships."
            label="Product updates"
          />
        )}
      </form.AppField>
      <form.AppField
        name="terms"
        validators={{
          onDynamic: ({ value }) =>
            value ? undefined : "Accept the terms to continue.",
        }}
      >
        {(field) => (
          <field.CheckboxField label="I accept the terms of service" required />
        )}
      </form.AppField>
      <form.AppForm>
        <form.SubmitButton successLabel="Sent">Send message</form.SubmitButton>
      </form.AppForm>
    </Form>
  );
};

export default Example;
