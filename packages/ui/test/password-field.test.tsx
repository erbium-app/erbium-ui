import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { describe, expect, it } from "vite-plus/test";

import { Form, useAppForm } from "#components/form";

const Probe = () => {
  const form = useAppForm({ defaultValues: { password: "" } });

  return (
    <Form form={form}>
      <form.AppField name="password">
        {(field) => <field.PasswordField label="Password" required />}
      </form.AppField>
      <form.Subscribe selector={(state) => state.values.password}>
        {(password) => <output aria-label="Form value">{password}</output>}
      </form.Subscribe>
    </Form>
  );
};

/** What a browser's autofill does: assigns the value, and React sees no event. */
const autofill = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value"
  )?.set?.call(input, value);
};

const setup = () => {
  render(
    <StrictMode>
      <Probe />
    </StrictMode>
  );

  return {
    input: screen.getByLabelText<HTMLInputElement>(/^Password/u),
    toggle: () => screen.getByRole("button", { name: "Show password" }),
    user: userEvent.setup(),
  };
};

describe("field.PasswordField", () => {
  it("keeps a typed password through every toggle", async () => {
    const { input, toggle, user } = setup();

    await user.type(input, "hunter2hunter2");
    await user.click(toggle());
    await user.click(toggle());
    await user.click(toggle());

    expect(input.value).toBe("hunter2hunter2");
  });

  it("keeps a password the browser filled without an event when it is revealed", async () => {
    const { input, toggle, user } = setup();

    autofill(input, "autofilled-secret");
    await user.click(toggle());

    expect([input.type, input.value]).toStrictEqual([
      "text",
      "autofilled-secret",
    ]);
  });

  it("gives the form the password the browser filled", async () => {
    const { input, toggle, user } = setup();

    autofill(input, "autofilled-secret");
    await user.click(toggle());

    expect(screen.getByLabelText("Form value").textContent).toBe(
      "autofilled-secret"
    );
  });
});
