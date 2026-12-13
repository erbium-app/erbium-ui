import { act, fireEvent, render, screen } from "@testing-library/react";
import { Schema } from "effect";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Form, useAppForm } from "#components/form";
import { StatefulButton } from "#components/stateful-button";
import type { StatefulButtonProps } from "#components/stateful-button";

const anyEmail = Schema.toStandardSchemaV1(
  Schema.Struct({ email: Schema.String })
);

const requiredEmail = Schema.toStandardSchemaV1(
  Schema.Struct({ email: Schema.NonEmptyString })
);

const status = () => screen.getByRole("status").textContent;

const settle = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

const RequiredEmail = () => {
  const form = useAppForm({
    defaultValues: { email: "" },
    onSubmit: () => {},
    validators: {
      onDynamic: requiredEmail,
    },
  });

  return (
    <Form form={form}>
      <form.SubmitButton>Subscribe</form.SubmitButton>
      <button
        type="button"
        onClick={() => {
          form.setFieldValue("email", "ada@example.com");
        }}
      >
        Fill
      </button>
    </Form>
  );
};

describe(StatefulButton, () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("announces loading and success while keeping its name", async () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <StatefulButton successLabel="Saved" onClick={onClick}>
        Save
      </StatefulButton>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    const loading = [button.dataset.state, status()];
    await settle();

    expect(loading).toStrictEqual(["loading", "Loading"]);
    expect([button.dataset.state, status()]).toStrictEqual([
      "success",
      "Saved",
    ]);
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
  });

  it("shows the error state and passes the reason to onError", async () => {
    const failure = new Error("offline");
    const onClick = vi.fn<() => Promise<void>>().mockRejectedValue(failure);
    const onError = vi.fn<NonNullable<StatefulButtonProps["onError"]>>();

    render(
      <StatefulButton errorDuration={500} onClick={onClick} onError={onError}>
        Save
      </StatefulButton>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    await settle();
    const failed = [button.dataset.state, status()];
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(failed).toStrictEqual(["error", "Failed"]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure);
    expect([button.dataset.state, status()]).toStrictEqual(["idle", ""]);
  });

  it("reports a failure without onError and stays clickable to retry", async () => {
    const report = vi.fn<typeof globalThis.reportError>();
    vi.stubGlobal("reportError", report);
    const failure = new Error("offline");
    const onClick = vi.fn<() => Promise<void>>().mockRejectedValue(failure);

    render(
      <StatefulButton errorLabel="Not saved" onClick={onClick}>
        Save
      </StatefulButton>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    await settle();
    const announced = status();
    fireEvent.click(button);

    expect(report).toHaveBeenCalledWith(failure);
    expect(announced).toBe("Not saved");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("ignores clicks while loading", () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(<StatefulButton onClick={onClick}>Save</StatefulButton>);
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(button.getAttribute("aria-busy")).toBe("true");
  });

  it("accepts a controlled error and keeps a passed aria-label", () => {
    render(
      <StatefulButton aria-label="Save draft" state="error">
        Save
      </StatefulButton>
    );

    expect(screen.getByRole("button").dataset.state).toBe("error");
    expect(screen.getByRole("button", { name: "Save draft" })).toBeTruthy();
    expect(status()).toBe("Failed");
  });

  it("follows a form submit to success or error", async () => {
    vi.useRealTimers();
    const report = vi.fn<typeof globalThis.reportError>();
    vi.stubGlobal("reportError", report);
    const failure = new Error("offline");
    let fail = true;

    const Subscribe = () => {
      const form = useAppForm({
        defaultValues: { email: "ada@example.com" },
        onSubmit: async () => {
          await Promise.resolve();

          if (fail) {
            throw failure;
          }
        },
        validators: {
          onDynamic: anyEmail,
        },
      });

      return (
        <Form form={form}>
          <form.SubmitButton>Subscribe</form.SubmitButton>
        </Form>
      );
    };

    render(<Subscribe />);
    const button = screen.getByRole("button", { name: "Subscribe" });
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(button.dataset.state).toBe("error");
    });
    const failed = [...report.mock.calls];
    fail = false;
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(button.dataset.state).toBe("success");
    });

    expect(failed).toStrictEqual([[failure]]);
  });

  it("returns a submit that fails validation to idle", async () => {
    vi.useRealTimers();
    const submitted = vi.fn<() => void>();

    const Subscribe = () => {
      const form = useAppForm({
        defaultValues: { email: "" },
        onSubmit: submitted,
        validators: {
          onDynamic: requiredEmail,
        },
      });

      return (
        <Form form={form}>
          <form.SubmitButton>Subscribe</form.SubmitButton>
        </Form>
      );
    };

    render(<Subscribe />);
    const button = screen.getByRole("button", { name: "Subscribe" });
    fireEvent.click(button);
    await settle();
    await settle();

    expect(submitted).not.toHaveBeenCalled();
    expect(button.dataset.state).toBe("idle");
  });

  it("resets after the default success and error durations", async () => {
    const onClick = vi
      .fn<() => Promise<void>>()
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error("offline"));

    vi.stubGlobal("reportError", vi.fn<typeof globalThis.reportError>());

    render(<StatefulButton onClick={onClick}>Save</StatefulButton>);
    const button = screen.getByRole("button", { name: "Save" });
    const phases: (string | undefined)[] = [];
    fireEvent.click(button);
    await settle();
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    phases.push(button.dataset.state);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    phases.push(button.dataset.state);
    fireEvent.click(button);
    await settle();
    act(() => {
      vi.advanceTimersByTime(2999);
    });
    phases.push(button.dataset.state);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    phases.push(button.dataset.state);

    expect(phases).toStrictEqual(["success", "idle", "error", "idle"]);
  });

  it("stays locked while loading even with disabled set to false", () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <StatefulButton disabled={false} onClick={onClick}>
        Save
      </StatefulButton>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  it("reports a rejection that settles after unmount", async () => {
    const report = vi.fn<typeof globalThis.reportError>();
    vi.stubGlobal("reportError", report);
    const failure = new Error("offline");
    const onClick = vi.fn<() => Promise<void>>().mockRejectedValue(failure);

    const { unmount } = render(
      <StatefulButton onClick={onClick}>Save</StatefulButton>
    );

    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    unmount();
    await settle();

    expect(report).toHaveBeenCalledExactlyOnceWith(failure);
  });

  it("keeps a failed validation idle after the field is edited", async () => {
    vi.useRealTimers();

    render(<RequiredEmail />);
    const button = screen.getByRole("button", { name: "Subscribe" });
    fireEvent.click(button);
    await settle();
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Fill" }));
    await settle();

    expect(button.dataset.state).toBe("idle");
  });
});
