// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import DeleteAccount from "#alert-dialog/variants/delete-account";
import ApiKey from "#dialog/variants/api-key";
import ForgotPassword from "#form/variants/forgot-password";
import ServerError from "#form/variants/server-error";
import Availability from "#input-group/variants/status";
import Passkeys from "#item/variants/passkeys";
import NewPassword from "#password-input/examples/password-input-new-password";

Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

Reflect.set(
  globalThis,
  "ResizeObserver",
  class {
    observe = vi.fn<() => void>();
    unobserve = vi.fn<() => void>();
    disconnect = vi.fn<() => void>();
  }
);

const strength = () => screen.getByRole("meter").ariaValueText;

const settled = { timeout: 3000 };

describe("auth examples", () => {
  afterEach(cleanup);

  it("shows a rejected sign-in above the button, then signs in", async () => {
    const user = userEvent.setup();
    render(<ServerError />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    const alert = await screen.findByRole("alert", {}, settled);

    expect(alert.textContent).toContain("The email or password is wrong.");

    await user.type(screen.getByLabelText("Password"), "password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(
        screen.getAllByRole("status").map(({ textContent }) => textContent)
      ).toContain("Signed in");
    }, settled);
  });

  it("moves focus to the confirmation after a reset link is sent", async () => {
    const user = userEvent.setup();
    render(<ForgotPassword />);

    await user.type(screen.getByLabelText(/Email/u), "sam@example.com");
    await user.click(screen.getByRole("button", { name: "Send link" }));

    const heading = await screen.findByRole(
      "heading",
      { name: "Check your email" },
      settled
    );

    expect(document.activeElement).toBe(heading);
  });

  it("says whether a username is free", async () => {
    const user = userEvent.setup();
    render(<Availability />);

    const input = screen.getByLabelText("Username");
    await user.type(input, "alex");

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toBe("alex is available");
    }, settled);

    await user.clear(input);
    await user.type(input, "sam");

    const alert = await screen.findByRole("alert", {}, settled);

    expect(alert.textContent).toBe("sam is taken.");
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("keeps the dialog open for a wrong password and closes it for the right one", async () => {
    const user = userEvent.setup();
    render(<DeleteAccount />);

    await user.click(screen.getByRole("button", { name: "Delete account" }));
    await user.type(await screen.findByLabelText(/^Password/u), "nope");
    await user.click(screen.getByRole("button", { name: "Delete account" }));

    const alert = await screen.findByRole("alert", {}, settled);

    expect(alert.textContent).toContain("Wrong password.");

    await user.clear(screen.getByLabelText(/^Password/u));
    await user.type(screen.getByLabelText(/^Password/u), "password");
    await user.click(screen.getByRole("button", { name: "Delete account" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    }, settled);
  });

  it("shows a new API key once", async () => {
    const user = userEvent.setup();
    render(<ApiKey />);

    await user.click(screen.getByRole("button", { name: "Create API key" }));
    await user.type(await screen.findByLabelText(/^Name/u), "Deploys");
    await user.click(screen.getByRole("button", { name: "Create key" }));

    const key = await screen.findByLabelText<HTMLInputElement>(
      "API key",
      {},
      settled
    );

    expect(key.value).toMatch(/^erb_live_/u);

    await user.click(screen.getByRole("button", { name: "Done" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    }, settled);
    await user.click(screen.getByRole("button", { name: "Create API key" }));

    await expect(
      screen.findByRole("heading", { name: "Create an API key" })
    ).resolves.toBeDefined();
  });

  it("offers a way back after the last passkey is removed", async () => {
    const user = userEvent.setup();
    render(<Passkeys />);

    await user.click(screen.getByRole("button", { name: "Remove MacBook" }));
    await user.click(screen.getByRole("button", { name: "Remove Phone" }));
    await user.click(
      screen.getByRole("button", { name: "Remove Security key" })
    );

    expect(screen.getByText("No passkeys")).toBeDefined();
  });

  it("rates a new password as it is typed", async () => {
    const user = userEvent.setup();
    render(<NewPassword />);

    expect(strength()).toBe("Not entered");

    await user.type(screen.getByLabelText("New password"), "short");

    expect(strength()).toBe("Weak");

    await user.type(screen.getByLabelText("New password"), "-And-Longer-42");

    expect(strength()).toBe("Strong");
  });
});
