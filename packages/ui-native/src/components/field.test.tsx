import { describe, expect, it } from "@jest/globals";
import { screen } from "@testing-library/react-native";

import { renderApp, styleOf } from "#test/render";

import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { Textarea } from "./textarea";

const email = (errors: string[] = []) => (
  <Field invalid={errors.length > 0} required>
    <FieldLabel>Email</FieldLabel>
    <Input testID="email" />
    <FieldDescription>For receipts.</FieldDescription>
    <FieldError errors={errors} />
  </Field>
);

/** The view around the input, which draws its surface. */
const surfaceOf = (testID: string) => {
  const { parent } = screen.getByTestId(testID);

  if (parent === null) {
    throw new Error(`${testID} has no surface.`);
  }

  return styleOf(parent);
};

describe("Field", () => {
  it("names and describes its input", async () => {
    await renderApp(email());

    expect(screen.getByLabelText("Email, required").props.testID).toBe("email");
    expect(screen.getByTestId("email").props.accessibilityHint).toContain(
      "For receipts."
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows each error once, in place of the description", async () => {
    await renderApp(email(["Enter an email.", "Enter an email.", ""]));

    expect(screen.getByText("Enter an email.")).toBeTruthy();
    expect(screen.queryByText("For receipts.")).toBeNull();
    expect(screen.getByTestId("email").props.accessibilityHint).toContain(
      "Enter an email."
    );
  });

  it("turns the input's rim to the error colour", async () => {
    await renderApp(email());
    const rest = surfaceOf("email").boxShadow;

    await screen.unmount();
    await renderApp(email(["Enter an email."]));

    expect(rest).toBeDefined();
    expect(surfaceOf("email").boxShadow).not.toBe(rest);
  });

  it("keeps the shadow off the text input, which would lose its padding", async () => {
    await renderApp(<Input testID="email" />);

    expect(styleOf(screen.getByTestId("email")).boxShadow).toBeUndefined();
  });

  it("fades and locks a disabled input", async () => {
    await renderApp(
      <Field disabled>
        <Input testID="email" />
      </Field>
    );

    expect(surfaceOf("email").opacity).toBe(0.5);
    expect(screen.getByTestId("email").props.editable).toBe(false);
  });

  it("colours the placeholder", async () => {
    await renderApp(<Input placeholder="you@example.com" testID="email" />);

    expect(screen.getByTestId("email").props.placeholderTextColor).toMatch(
      /^#/u
    );
  });

  it("gives a textarea room for several lines", async () => {
    await renderApp(<Textarea testID="note" />);

    expect(screen.getByTestId("note").props.multiline).toBe(true);
    expect(styleOf(screen.getByTestId("note")).minHeight).toBe(64);
  });
});
