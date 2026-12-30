import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Schema } from "effect";
import { describe, expect, it, vi } from "vite-plus/test";

import { Form, useAppForm } from "#components/form";

const rejected = "The email or password is wrong.";

const SignIn = () => {
  const form = useAppForm({
    defaultValues: { email: "" },
    validators: {
      onSubmitAsync: async ({ value }) =>
        await Promise.resolve(value.email === "sam" ? undefined : rejected),
    },
  });

  return (
    <Form form={form}>
      <form.AppField name="email">
        {(field) => <field.TextField label="Email" />}
      </form.AppField>
      <form.FormError />
      <form.SubmitButton successLabel="Signed in">Sign in</form.SubmitButton>
    </Form>
  );
};

const Range = Schema.toStandardSchemaV1(
  Schema.Struct({
    from: Schema.String.check(Schema.isNonEmpty({ message: "Enter a start." })),
    to: Schema.String,
  }).check(
    Schema.makeFilter(({ from, to }) =>
      from === to ? "The start and end are the same." : undefined
    )
  )
);

const RangeForm = ({ from }: { from: string }) => {
  const form = useAppForm({
    defaultValues: { from, to: from },
    validators: { onDynamic: Range },
  });

  return (
    <Form form={form}>
      <form.AppField name="from">
        {(field) => <field.TextField label="From" />}
      </form.AppField>
      <form.FormError />
      <form.SubmitButton>Save</form.SubmitButton>
    </Form>
  );
};

describe("form.FormError", () => {
  it("announces a rejected submit, and clears it on the next edit", async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    expect(screen.queryByRole("alert")).toBeNull();

    await user.type(screen.getByLabelText("Email"), "alex");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe(rejected);
    expect(alert.dataset).toMatchObject({ slot: "form-error" });

    await user.type(screen.getByLabelText("Email"), "a");
    await waitFor(() => {
      expect(screen.queryByRole("alert")).toBeNull();
    });
  });

  it("can be submitted again without an edit, such as after a lost connection", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<() => void>();
    let online = false;

    const Retry = () => {
      const form = useAppForm({
        onSubmit,
        defaultValues: { email: "sam" },
        validators: {
          onSubmitAsync: async () =>
            await Promise.resolve(online ? undefined : "No connection."),
        },
      });

      return (
        <Form form={form}>
          <form.FormError />
          <form.SubmitButton>Send</form.SubmitButton>
        </Form>
      );
    };

    render(<Retry />);
    await user.click(screen.getByRole("button", { name: "Send" }));
    await screen.findByRole("alert");

    online = true;
    await user.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledOnce();
    });

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a schema issue without a path", async () => {
    render(<RangeForm from="May" />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    const alert = await screen.findByRole("alert");

    expect(alert.textContent).toBe("The start and end are the same.");
  });

  it("leaves an issue with a path to its field", async () => {
    render(<RangeForm from="" />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    const alert = await screen.findByRole("alert");

    expect(alert.dataset).toMatchObject({ slot: "field-error" });
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
