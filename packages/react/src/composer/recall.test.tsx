import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { useEditorInstance } from "#editor/context";

import {
  Composer,
  createComposerDraft,
  useComposerAvailability,
} from "./index";
import type { ComposerDraft, ComposerRootProps } from "./index";

const draft = (...content: object[]) =>
  createComposerDraft({
    type: "doc",
    content: [{ type: "paragraph", content }],
  });

const prompt = (text: string) => draft({ type: "text", text });

const Controls = () => {
  const editor = useEditorInstance();

  return (
    <>
      <Composer.Input />
      <output>{useComposerAvailability()}</output>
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
        onClick={() => {
          editor?.commands.setTextSelection(2);
        }}
      >
        Move
      </button>
      <button
        type="button"
        onClick={() => {
          editor?.commands.undo();
        }}
      >
        Undo
      </button>
    </>
  );
};

const open = async (
  props: Pick<ComposerRootProps, "attached" | "history" | "onDraftChange">
) => {
  render(
    <Composer.Root scopeKey="A" label="Prompt" onSubmit={() => {}} {...props}>
      <Controls />
    </Composer.Root>
  );

  const input = await screen.findByRole("textbox");

  return {
    press: (key: string, options: KeyboardEventInit = {}) =>
      fireEvent.keyDown(input, { key, ...options }),
    text: () => input.textContent,
  };
};

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("prompt recall", () => {
  it("walks back through sent prompts and returns to the empty draft", async () => {
    const { press, text } = await open({
      history: [prompt("first"), prompt("second"), prompt("second")],
    });

    const visit = (key: string) => {
      press(key);

      return text();
    };

    // The repeated prompt is one stop, and the oldest is the last.
    expect(["1", "2", "3"].map(() => visit("ArrowUp"))).toStrictEqual([
      "second",
      "first",
      "first",
    ]);
    expect(["1", "2", "3"].map(() => visit("ArrowDown"))).toStrictEqual([
      "second",
      "",
      "",
    ]);
  });

  it("never replaces unsent text or an edited prompt", async () => {
    const { press, text } = await open({
      history: [prompt("first"), prompt("second")],
    });

    click("Type");
    press("ArrowUp");

    expect(text()).toBe("x");

    click("Undo");
    press("ArrowUp");
    click("Type");

    expect(text()).toBe("secondx");

    press("ArrowUp");

    expect(text()).toBe("secondx");
  });

  it("leaves the arrows to the caret inside the text, with modifiers and while composing", async () => {
    const { press, text } = await open({
      history: [prompt("first"), prompt("second")],
    });

    press("ArrowUp", { shiftKey: true });
    press("ArrowUp", { isComposing: true });

    expect(text()).toBe("");

    press("ArrowUp");
    click("Move");
    press("ArrowUp");

    expect(text()).toBe("second");
  });

  it("recalls beside a reference the host attached, and keeps it", async () => {
    const { press, text } = await open({
      attached: [{ scope: "chat", id: "1", kind: "image", label: "Sunset" }],
      history: [prompt("first"), prompt("second")],
    });

    await waitFor(() => {
      expect(text()).toContain("Sunset");
    });

    const visit = (key: string) => {
      press(key);

      return text()?.replaceAll(/\s+/gu, " ").trim();
    };

    const alone = text()?.replaceAll(/\s+/gu, " ").trim();

    expect(
      ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown"].map(visit)
    ).toStrictEqual([
      `${alone} second`,
      `${alone} first`,
      `${alone} second`,
      alone,
    ]);
  });

  it("undoes a recall and keeps browsing out of the stored draft", async () => {
    const onDraftChange = vi.fn<(value: ComposerDraft | null) => void>();

    const { press, text } = await open({
      history: [prompt("first")],
      onDraftChange,
    });

    press("ArrowUp");

    expect(onDraftChange).not.toHaveBeenCalled();

    click("Type");

    expect(onDraftChange).toHaveBeenCalledOnce();

    click("Undo");
    await waitFor(() => {
      expect(text()).toBe("");
    });
  });

  it("passes over another schema's prompt and names a file that is gone", async () => {
    const { press, text } = await open({
      history: [
        draft(
          {
            type: "reference",
            attrs: { scope: "A", id: "1", kind: "file", label: "notes.md" },
          },
          { type: "text", text: " summary" }
        ),
        createComposerDraft({ type: "doc", content: [{ type: "retired" }] }),
      ],
    });

    press("ArrowUp");

    expect(text()).toBe("@notes.md summary");
    expect(screen.getByRole("status").textContent).toBe("ready");
  });
});
