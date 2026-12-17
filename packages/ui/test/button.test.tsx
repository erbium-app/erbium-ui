import { act, fireEvent, render, screen } from "@testing-library/react";
import { Schema } from "effect";
import { createRef } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import { Button } from "#components/button";
import type { ButtonProps } from "#components/button";
import { ButtonGroup } from "#components/button-group";
import { Form, useAppForm } from "#components/form";

describe(Button, () => {
  it("keeps the link role when given a destination", () => {
    render(<Button href="/docs">Docs</Button>);

    expect(screen.getByRole("link", { name: "Docs" }).dataset.slot).toBe(
      "button"
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("defaults to a native button of type button and keeps a given type", () => {
    render(
      <>
        <Button>Plain</Button>
        <Button type="submit">Send</Button>
      </>
    );

    expect(
      screen.getByRole("button", { name: "Plain" }).getAttribute("type")
    ).toBe("button");
    expect(
      screen.getByRole("button", { name: "Send" }).getAttribute("type")
    ).toBe("submit");
  });

  it("renders a custom target with the button role", () => {
    render(
      <Button nativeButton={false} render={<span />}>
        Custom
      </Button>
    );
    const button = screen.getByRole("button", { name: "Custom" });

    expect(button.tagName).toBe("SPAN");
    expect(button.dataset.slot).toBe("button");
  });

  it("passes its ref to the element, with or without a hotkey", () => {
    const plain = createRef<HTMLButtonElement>();
    const bound = createRef<HTMLButtonElement>();

    render(
      <>
        <Button ref={plain}>Plain</Button>
        <Button ref={bound} hotkey="Shift+K">
          Bound
        </Button>
      </>
    );

    expect(plain.current).toBe(screen.getByRole("button", { name: "Plain" }));
    expect(bound.current).toBe(screen.getByRole("button", { name: "Bound" }));
  });

  it("lets a click handler prevent the form submit", () => {
    const submitted = vi.fn<() => void>();

    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted();
        }}
      >
        <Button
          type="submit"
          onClick={(event) => {
            event.preventDefault();
          }}
        >
          Send
        </Button>
      </form>
    );
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(submitted).not.toHaveBeenCalled();
  });

  it("stays focusable while disabled when asked", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button disabled focusableWhenDisabled onClick={onClick}>
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });
    button.focus();
    fireEvent.click(button);

    expect(document.activeElement).toBe(button);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("clicks itself on its hotkey and names the shortcut", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button hotkey="Shift+K" onClick={onClick}>
        Open
      </Button>
    );
    const button = screen.getByRole("button", { name: "Open" });
    fireEvent.keyDown(document, { code: "KeyK", key: "K", shiftKey: true });

    expect(button.getAttribute("aria-keyshortcuts")).toBe("Shift+K");
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("ignores its hotkey while disabled", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button disabled hotkey="Shift+K" onClick={onClick}>
        Open
      </Button>
    );
    fireEvent.keyDown(document, { code: "KeyK", key: "K", shiftKey: true });

    expect(
      screen
        .getByRole("button", { name: "Open" })
        .hasAttribute("aria-keyshortcuts")
    ).toBeFalsy();
    expect(onClick).not.toHaveBeenCalled();
  });

  it.each([
    ["Mod+S", { code: "KeyS", key: "s" }, true],
    ["Mod+Z", { code: "KeyZ", key: "z" }, false],
    ["Shift+K", { code: "KeyK", key: "K", shiftKey: true }, false],
  ] as const)(
    "decides whether the browser gets %s while disabled",
    (hotkey, pressed, held) => {
      render(
        <Button disabled hotkey={hotkey}>
          Open
        </Button>
      );

      // jsdom reports no platform, so Mod is Control.
      const passed = fireEvent.keyDown(document, {
        ctrlKey: hotkey.startsWith("Mod"),
        ...pressed,
      });

      expect(passed).toBe(!held);
    }
  );

  it("inherits the group size unless it sets its own", () => {
    render(
      <ButtonGroup size="sm">
        <Button>Inherited</Button>
        <Button size="xs">Own</Button>
      </ButtonGroup>
    );

    expect(screen.getByRole("button", { name: "Inherited" }).dataset.size).toBe(
      "sm"
    );
    expect(screen.getByRole("button", { name: "Own" }).dataset.size).toBe("xs");
  });

  it("keeps a plain button's children as its direct content", () => {
    render(
      <Button>
        <svg aria-hidden data-testid="glyph" />
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });

    expect(screen.getByTestId("glyph").parentElement).toBe(button);
    expect(button.lastChild?.textContent).toBe("Save");
  });

  it("is the group's direct slotted child", () => {
    render(
      <ButtonGroup>
        <Button>First</Button>
        <Button onClick={() => {}}>Last</Button>
      </ButtonGroup>
    );
    const group = screen.getByRole("group");

    expect([...group.children]).toStrictEqual(screen.getAllByRole("button"));
  });
});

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

const RequiredEmail = ({ email = "" }: { email?: string }) => {
  const form = useAppForm({
    defaultValues: { email },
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

describe("Button actions", () => {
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
      <Button successLabel="Saved" onClick={onClick}>
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    const loading = [button.dataset.buttonState, status()];
    await settle();

    expect(loading).toStrictEqual(["loading", "Loading"]);
    expect([button.dataset.buttonState, status()]).toStrictEqual([
      "success",
      "Saved",
    ]);
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
  });

  it("shows the error state and passes the reason to onActionError", async () => {
    const failure = new Error("offline");
    const onClick = vi.fn<() => Promise<void>>().mockRejectedValue(failure);
    const onActionError = vi.fn<NonNullable<ButtonProps["onActionError"]>>();

    render(
      <Button
        errorDuration={500}
        onClick={onClick}
        onActionError={onActionError}
      >
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    await settle();
    const failed = [button.dataset.buttonState, status()];
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(failed).toStrictEqual(["error", "Failed"]);
    expect(onActionError).toHaveBeenCalledExactlyOnceWith(failure);
    expect([button.dataset.buttonState, status()]).toStrictEqual(["idle", ""]);
  });

  it("reports a failure without onActionError and stays clickable to retry", async () => {
    const report = vi.fn<typeof globalThis.reportError>();
    vi.stubGlobal("reportError", report);
    const failure = new Error("offline");
    const onClick = vi.fn<() => Promise<void>>().mockRejectedValue(failure);

    render(
      <Button errorLabel="Not saved" onClick={onClick}>
        Save
      </Button>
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

    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledOnce();
    expect(button.getAttribute("aria-busy")).toBe("true");
  });

  it("accepts a controlled error and keeps a passed aria-label", () => {
    render(
      <Button aria-label="Save draft" state="error">
        Save
      </Button>
    );

    expect(screen.getByRole("button").dataset.buttonState).toBe("error");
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
      expect(button.dataset.buttonState).toBe("error");
    });
    const failed = [...report.mock.calls];
    fail = false;
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(button.dataset.buttonState).toBe("success");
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
    expect(button.dataset.buttonState).toBe("idle");
  });

  it("resets after the default success and error durations", async () => {
    const onClick = vi
      .fn<() => Promise<void>>()
      .mockResolvedValueOnce()
      .mockRejectedValueOnce(new Error("offline"));

    vi.stubGlobal("reportError", vi.fn<typeof globalThis.reportError>());

    render(<Button onClick={onClick}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    const phases: (string | undefined)[] = [];
    fireEvent.click(button);
    await settle();
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    phases.push(button.dataset.buttonState);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    phases.push(button.dataset.buttonState);
    fireEvent.click(button);
    await settle();
    act(() => {
      vi.advanceTimersByTime(2999);
    });
    phases.push(button.dataset.buttonState);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    phases.push(button.dataset.buttonState);

    expect(phases).toStrictEqual(["success", "idle", "error", "idle"]);
  });

  it("stays locked while loading even with disabled set to false", () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <Button disabled={false} onClick={onClick}>
        Save
      </Button>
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

    const { unmount } = render(<Button onClick={onClick}>Save</Button>);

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

    expect(button.dataset.buttonState).toBe("idle");
  });

  it("keeps one root, its ref, its label and one status across phases", async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <ButtonGroup>
        <Button ref={ref} onClick={onClick}>
          Save
        </Button>
      </ButtonGroup>
    );
    const group = screen.getByRole("group");
    const button = screen.getByRole("button", { name: "Save" });
    const output = screen.getByRole("status");
    fireEvent.click(button);
    const loading = [ref.current, screen.getByRole("status")];
    await settle();

    expect([...group.children]).toStrictEqual([button]);
    expect(output.parentElement).toBe(button);
    expect(loading).toStrictEqual([button, output]);
    expect(screen.getAllByRole("status")).toStrictEqual([output]);
    expect(screen.getByRole("button", { name: "Save" })).toBe(button);
  });

  it("stays plain for a click that returns nothing", () => {
    const onClick = vi.fn<() => void>();

    render(<Button onClick={onClick}>Open</Button>);
    const button = screen.getByRole("button", { name: "Open" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(2);
    expect(button.dataset.buttonState).toBe("idle");
    expect(button.getAttribute("aria-busy")).toBe("false");
  });

  it("releases the button after a synchronous throw", () => {
    const failure = new Error("broken");

    const onClick = vi.fn<() => void>().mockImplementationOnce(() => {
      throw failure;
    });

    const report = vi.fn<(event: ErrorEvent) => void>((event) => {
      event.preventDefault();
    });

    window.addEventListener("error", report);

    render(<Button onClick={onClick}>Open</Button>);
    const button = screen.getByRole("button", { name: "Open" });
    fireEvent.click(button);
    fireEvent.click(button);
    window.removeEventListener("error", report);

    expect(onClick).toHaveBeenCalledTimes(2);
    expect(button.dataset.buttonState).toBe("idle");
  });

  it("follows a thenable from another realm", async () => {
    // Only its `then` says it is a promise, as with one from another realm.
    const thenable = {
      // oxlint-disable-next-line unicorn/no-thenable -- the object stands in for a foreign promise.
      then: (resolve: () => void) => {
        resolve();
      },
    };

    render(<Button onClick={() => thenable}>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    await settle();

    expect(button.dataset.buttonState).toBe("success");
  });

  it("reports a controlled rejection and leaves the phase to its owner", async () => {
    const failure = new Error("offline");
    const onActionError = vi.fn<NonNullable<ButtonProps["onActionError"]>>();
    const onStateChange = vi.fn<NonNullable<ButtonProps["onStateChange"]>>();
    const onClick = vi.fn<() => Promise<void>>().mockRejectedValue(failure);

    render(
      <Button
        state="idle"
        onClick={onClick}
        onActionError={onActionError}
        onStateChange={onStateChange}
      >
        Save
      </Button>
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await settle();

    expect(onActionError).toHaveBeenCalledExactlyOnceWith(failure);
    expect(onStateChange).not.toHaveBeenCalled();
    expect(screen.getByRole("button").dataset.buttonState).toBe("idle");
  });

  it("stays clickable during a controlled success", () => {
    const onClick = vi.fn<() => void>();

    render(
      <Button state="success" onClick={onClick}>
        Copy
      </Button>
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("locks a submit button while its success shows", async () => {
    vi.useRealTimers();

    render(<RequiredEmail email="ada@example.com" />);
    const button = screen.getByRole("button", { name: "Subscribe" });
    fireEvent.click(button);
    await vi.waitFor(() => {
      expect(button.dataset.buttonState).toBe("success");
    });

    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  it("drops its hotkey while busy", () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <Button hotkey="Shift+K" onClick={onClick}>
        Save
      </Button>
    );
    const button = screen.getByRole("button", { name: "Save" });
    fireEvent.click(button);
    fireEvent.keyDown(document, { code: "KeyK", key: "K", shiftKey: true });

    expect(onClick).toHaveBeenCalledOnce();
    expect(button.hasAttribute("aria-keyshortcuts")).toBeFalsy();
  });

  it("names an icon button by its hidden text in every phase", async () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <Button size="icon" successLabel="Downloaded" onClick={onClick}>
        <svg aria-hidden />
        <span className="sr-only">Download</span>
      </Button>
    );
    const button = screen.getByRole("button", { name: "Download" });
    fireEvent.click(button);
    await settle();

    expect(screen.getByRole("button", { name: "Download" })).toBe(button);
    expect(status()).toBe("Downloaded");
  });

  it("keeps a caller's aria-labelledby", async () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <>
        <span id="external">Publish draft</span>
        <Button aria-labelledby="external" onClick={onClick}>
          Publish
        </Button>
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Publish draft" }));
    await settle();

    expect(screen.getByRole("button", { name: "Publish draft" })).toBeTruthy();
  });

  it("gives concurrent actions their own status", () => {
    const onClick = vi.fn<() => Promise<void>>().mockResolvedValue();

    render(
      <>
        <Button onClick={onClick}>Save</Button>
        <Button onClick={onClick}>Publish</Button>
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      screen.getAllByRole("status").map((output) => output.textContent)
    ).toStrictEqual(["Loading", ""]);
  });
});

// The feedback grid holds the idle, loading, success and error layers in order.
const feedbackLayers = (name: string) => [
  ...(screen.getByRole("button", { name }).firstElementChild?.children ?? []),
];

describe("Button feedback motion", () => {
  it("morphs an icon button's glyphs in place and slides a text label", () => {
    render(
      <>
        <Button size="icon" state="success" aria-label="Copy">
          <svg aria-hidden />
        </Button>
        <Button state="success">Save</Button>
      </>
    );

    const [iconIdle, , iconSuccess] = feedbackLayers("Copy");
    const [textIdle, , textSuccess] = feedbackLayers("Save");

    expect([iconIdle?.className, iconSuccess?.className]).toStrictEqual([
      expect.stringContaining("scale-50"),
      expect.stringContaining("scale-100"),
    ]);
    expect([textIdle?.className, textSuccess?.className]).toStrictEqual([
      expect.stringContaining("-translate-y-1"),
      expect.stringContaining("translate-y-0"),
    ]);
  });
});

describe("Button feedback layout", () => {
  it("lays out a trigger's label with the button's own distribution", () => {
    render(
      <Button className="w-50 justify-between" onClick={() => {}}>
        <span>Select framework</span>
        <svg aria-hidden />
      </Button>
    );
    const button = screen.getByRole("button", { name: "Select framework" });
    const grid = button.firstElementChild;
    const [label, ...results] = feedbackLayers("Select framework");

    // jsdom computes no layout, so the class contract stands in for the geometry.
    expect(grid?.className.split(" ")).toContain("grow");
    expect(grid?.className).toContain("[justify-content:inherit]");
    expect(label?.className).toContain("justify-self-stretch");
    expect(label?.className).toContain("[justify-content:inherit]");
    expect(
      results.every((layer) => layer.className.includes("justify-center"))
    ).toBeTruthy();
  });
});

describe("Button types", () => {
  it("rejects element labels and action props on links", () => {
    const element = (
      <>
        {/* @ts-expect-error feedback labels are plain text */}
        <Button successLabel={<b>Saved</b>}>Save</Button>
        {/* @ts-expect-error a link has no action phase */}
        <Button href="/docs" state="loading">
          Docs
        </Button>
      </>
    );

    expect(element).toBeTruthy();
  });
});
