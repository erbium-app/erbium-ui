import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Field, FieldLabel } from "#components/field";
import { PasswordInput } from "#components/password-input";

const toggle = () => screen.getByRole("button", { name: "Show password" });

describe("password input", () => {
  it("shows and hides the password with a pressed toggle", () => {
    render(<PasswordInput aria-label="Password" />);
    const input = screen.getByLabelText("Password");

    expect(input.getAttribute("type")).toBe("password");
    expect(toggle().getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(toggle());

    expect(input.getAttribute("type")).toBe("text");
    expect(toggle().getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(toggle());

    expect(input.getAttribute("type")).toBe("password");
  });

  it("turns autocomplete off only while the password shows", () => {
    render(<PasswordInput aria-label="Password" />);
    const input = screen.getByLabelText("Password");

    expect(input.getAttribute("autocomplete")).toBe("current-password");

    fireEvent.click(toggle());

    expect(input.getAttribute("autocomplete")).toBe("off");

    fireEvent.click(toggle());

    expect(input.getAttribute("autocomplete")).toBe("current-password");
  });

  it("points the toggle at the input inside a Field", () => {
    render(
      <Field>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput />
      </Field>
    );

    const input = screen.getByLabelText("Password");

    expect(input.id).not.toBe("");
    expect(toggle().getAttribute("aria-controls")).toBe(input.id);
  });

  it("hides a shown password when the form is submitted", () => {
    render(
      <form aria-label="Sign in">
        <PasswordInput aria-label="Password" />
      </form>
    );
    const input = screen.getByLabelText("Password");

    fireEvent.click(toggle());

    expect(input.getAttribute("type")).toBe("text");

    fireEvent.submit(screen.getByRole("form"));

    expect(input.getAttribute("type")).toBe("password");
  });

  it("restores the initial visibility when the form is reset", () => {
    render(
      <form aria-label="Sign in">
        <PasswordInput aria-label="Password" defaultRevealed />
      </form>
    );
    const input = screen.getByLabelText("Password");

    fireEvent.click(toggle());

    expect(input.getAttribute("type")).toBe("password");

    fireEvent.reset(screen.getByRole("form"));

    expect(input.getAttribute("type")).toBe("text");
  });

  it("reports why the visibility changed, and lets a caller cancel it", () => {
    const onRevealedChange =
      vi.fn<
        (
          revealed: boolean,
          details: { reason: string; cancel: () => void }
        ) => void
      >();

    render(
      <form aria-label="Sign in">
        <PasswordInput
          aria-label="Password"
          onRevealedChange={onRevealedChange}
        />
      </form>
    );
    const input = screen.getByLabelText("Password");

    fireEvent.click(toggle());
    fireEvent.submit(screen.getByRole("form"));

    expect(
      onRevealedChange.mock.calls.map(([revealed, { reason }]) => [
        revealed,
        reason,
      ])
    ).toStrictEqual([
      [true, "none"],
      [false, "form-submit"],
    ]);

    onRevealedChange.mockImplementation((_revealed, details) => {
      details.cancel();
    });
    fireEvent.click(toggle());

    expect(input.getAttribute("type")).toBe("password");
  });

  it("disables the input and the toggle together", () => {
    render(<PasswordInput aria-label="Password" disabled />);

    expect(screen.getByLabelText("Password")).toHaveProperty("disabled", true);
    expect(toggle().hasAttribute("disabled")).toBeTruthy();
  });

  it("disables the toggle when the surrounding Field is disabled", () => {
    render(
      <Field disabled>
        <FieldLabel>Password</FieldLabel>
        <PasswordInput />
      </Field>
    );

    expect(screen.getByLabelText("Password")).toHaveProperty("disabled", true);
    expect(toggle().hasAttribute("disabled")).toBeTruthy();
  });
});
