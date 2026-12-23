import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useEditorInstance } from "#editor/context";

import {
  Composer,
  useComposerActions,
  useComposerCanSubmit,
  useComposerSubmission,
} from "./index";
import type { ComposerIntent, ComposerRequest, ComposerReceipt } from "./index";

const Controls = () => {
  const editor = useEditorInstance();
  const ready = useComposerCanSubmit();
  const { submit, reconcile } = useComposerActions();
  const state = useComposerSubmission();

  return (
    <>
      <Composer.Input />
      <button
        type="button"
        onClick={() => {
          editor?.commands.insertContent("x");
        }}
      >
        Type
      </button>
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          submit();
        }}
      >
        Send
      </button>
      {state.kind === "uncertain" && (
        <button
          type="button"
          onClick={() => {
            reconcile({ kind: "accepted", operationId: state.operationId });
          }}
        >
          Confirm
        </button>
      )}
    </>
  );
};

type Request = ComposerRequest<undefined, ComposerIntent>;

const fixture = (
  onSubmit: (request: Request) => Promise<ComposerReceipt> | ComposerReceipt,
  scopeKey = "A"
) => (
  <Composer.Root
    scopeKey={scopeKey}
    label="Prompt"
    delivery={{ submit: onSubmit }}
  >
    <Controls />
  </Composer.Root>
);

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("composer", () => {
  it("locks duplicate sends and keeps edits during submission", async () => {
    let accept!: () => void;

    const send = vi.fn<(request: Request) => Promise<ComposerReceipt>>(
      async ({ operationId }) => {
        // oxlint-disable-next-line promise/avoid-new -- the host controls when the receipt arrives.
        await new Promise<void>((resolve) => {
          accept = resolve;
        });

        return { kind: "accepted", operationId };
      }
    );

    render(fixture(send));
    const input = await screen.findByRole("textbox");
    click("Send");

    expect(send).not.toHaveBeenCalled();

    click("Type");
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.keyDown(input, { key: "Enter" });
    click("Type");
    await act(async () => {
      accept();
      await Promise.resolve();
    });

    expect(send).toHaveBeenCalledOnce();
    expect(
      send.mock.calls[0]?.[0].snapshot.document.content?.[0]?.content?.[0]?.text
    ).toBe("x");
    expect(input.textContent).toBe("xx");
  });

  it("preserves rejection and reconciles a mismatched receipt before clearing", async () => {
    let first = true;
    render(
      fixture(({ operationId }) => {
        if (first) {
          first = false;

          return { kind: "rejected", reason: "offline", operationId };
        }

        return { kind: "accepted", operationId: "other" };
      })
    );
    await screen.findByRole("textbox");
    click("Type");
    click("Send");
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Send" }).hasAttribute("disabled")
      ).toBeFalsy();
    });
    click("Send");
    await screen.findByText("Confirm");

    expect(screen.getByRole("textbox").textContent).toBe("x");

    click("Confirm");
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("");
    });
  });

  it("resets Tiptap history without remounting controls", async () => {
    render(fixture(({ operationId }) => ({ kind: "accepted", operationId })));
    await screen.findByRole("textbox");
    const control = screen.getByRole("button", { name: "Type" });
    click("Type");
    click("Send");
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("");
    });

    expect(screen.getByRole("button", { name: "Type" })).toBe(control);

    fireEvent.keyDown(screen.getByRole("textbox"), { key: "z", ctrlKey: true });

    expect(screen.getByRole("textbox").textContent).toBe("");
  });

  it("isolates pending receipts across A to B to A", async () => {
    const send = vi.fn<(request: Request) => ComposerReceipt>(
      ({ operationId }) => ({ kind: "uncertain", operationId })
    );

    const { rerender } = render(fixture(send));
    await screen.findByRole("textbox");
    click("Type");
    click("Send");
    await screen.findByText("Confirm");
    rerender(fixture(send, "B"));
    rerender(fixture(send));
    await screen.findByRole("textbox");

    expect(send.mock.calls[0]?.[0].signal.aborted).toBeTruthy();
    expect(screen.queryByText("Confirm")).toBeNull();
  });

  it("follows a changed submit shortcut without resetting the draft", async () => {
    const send = vi.fn<() => void>();

    const view = (submitOn: "enter" | "mod-enter") => (
      <Composer.Root
        scopeKey="A"
        label="Prompt"
        submitOn={submitOn}
        onSubmit={send}
      >
        <Controls />
      </Composer.Root>
    );

    const { rerender } = render(view("enter"));
    const input = await screen.findByRole("textbox");
    click("Type");
    rerender(view("mod-enter"));

    expect(screen.getByRole("textbox")).toBe(input);

    fireEvent.keyDown(input, { key: "Enter" });

    expect(send).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });
    await waitFor(() => {
      expect(send).toHaveBeenCalledOnce();
    });
  });
});
