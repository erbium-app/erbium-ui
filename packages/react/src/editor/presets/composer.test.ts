import { Editor, getSchema } from "@tiptap/core";
import { describe, expect, it, vi } from "vite-plus/test";

import { createComposerExtensions } from "./composer";

const enterIn = (editor: Editor, options: KeyboardEventInit = {}) =>
  editor.view.dom.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Enter", ...options })
  );

describe("composer preset", () => {
  it("reserves plain Enter for the host while Shift+Enter stays in the document", () => {
    const onSubmit = vi.fn<(editor: Editor) => void>();

    const editor = new Editor({
      extensions: createComposerExtensions({ onSubmit }),
    });

    try {
      const enter = (options?: KeyboardEventInit) => enterIn(editor, options);

      enter({ shiftKey: true });

      expect(editor.state.doc.firstChild?.firstChild?.type.name).toBe(
        "hardBreak"
      );

      enter({ repeat: true });
      enter({ isComposing: true });

      expect(onSubmit).not.toHaveBeenCalled();

      enter();

      expect(onSubmit).toHaveBeenCalledExactlyOnceWith(editor);

      editor.setEditable(false);
      enter();

      expect(onSubmit).toHaveBeenCalledOnce();
    } finally {
      editor.destroy();
    }
  });

  it("supports structured prompts without a page view", () => {
    const schema = getSchema(createComposerExtensions());

    expect(schema.nodes.heading).toBeDefined();
    expect(schema.nodes.hardBreak).toBeDefined();
    expect(schema.marks.bold).toBeDefined();
  });

  it("keeps history local to each draft even when extensions are shared", () => {
    const extensions = createComposerExtensions();
    const first = new Editor({ extensions });
    const second = new Editor({ extensions });

    try {
      first
        .chain()
        .insertContent("One")
        .setHardBreak()
        .insertContent("Two")
        .run();
      second.commands.insertContent("Other");

      expect(first.getHTML()).toBe("<p>One<br>Two</p>");
      expect(first.commands.undo()).toBeTruthy();
      expect(first.isEmpty).toBeTruthy();
      expect(second.getText()).toBe("Other");
      expect(second.commands.undo()).toBeTruthy();
    } finally {
      first.destroy();
      second.destroy();
    }
  });
});

describe("prompt interactions", () => {
  it("uses modified Enter on demand", () => {
    const onSubmit = vi.fn<(editor: Editor) => void>();

    const editor = new Editor({
      extensions: createComposerExtensions({ submitOn: "mod-enter", onSubmit }),
    });

    try {
      editor.view.dom.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter" })
      );

      expect(editor.state.doc.childCount).toBe(2);
      expect(onSubmit).not.toHaveBeenCalled();

      editor.view.dom.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true })
      );

      expect(onSubmit).toHaveBeenCalledOnce();
    } finally {
      editor.destroy();
    }
  });

  it("inserts a line on the return key of a phone and keeps Mod+Enter to send", () => {
    const onSubmit = vi.fn<(editor: Editor) => void>();

    const editor = new Editor({
      extensions: createComposerExtensions({ onSubmit }),
    });

    let pointers = ["(pointer: coarse)"];

    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: pointers.includes(query),
    }));

    try {
      enterIn(editor);

      expect(onSubmit).not.toHaveBeenCalled();
      expect(editor.state.doc.childCount).toBe(2);

      enterIn(editor, { metaKey: true });

      expect(onSubmit).toHaveBeenCalledOnce();

      // A tablet with a trackpad has a keyboard too.
      pointers = ["(pointer: coarse)", "(any-pointer: fine)"];
      enterIn(editor);

      expect(onSubmit).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
      editor.destroy();
    }
  });

  it("keeps the hint outside content, dismisses and accepts literal text", async () => {
    const editor = new Editor({
      extensions: createComposerExtensions({
        completion: { complete: () => "<test>" },
      }),
    });

    document.body.append(editor.view.dom);

    try {
      const press = (key: string) =>
        editor.view.dom.dispatchEvent(
          new KeyboardEvent("keydown", { key, cancelable: true })
        );

      editor.view.dom.focus();
      await Promise.resolve();

      expect(
        editor.view.dom.querySelector("[data-editor-completion]")?.textContent
      ).toBe("<test>");
      expect(editor.isEmpty).toBeTruthy();

      press("Escape");

      expect(
        editor.view.dom.querySelector("[data-editor-completion]")
      ).toBeNull();
      expect(press("Tab")).toBeTruthy();

      editor.commands.insertContent("a");
      await Promise.resolve();
      vi.spyOn(editor.view, "coordsAtPos").mockReturnValue(new DOMRect());
      press("Tab");

      expect(editor.getText()).toBe("a<test>");
    } finally {
      editor.destroy();
    }
  });

  it("discards late results after edits and aborts on blur", async () => {
    const signals: AbortSignal[] = [];

    const editor = new Editor({
      extensions: createComposerExtensions({
        completion: {
          complete: ({ signal }) => {
            signals.push(signal);

            return signals.length === 1 ? "stale" : "valid";
          },
        },
      }),
    });

    document.body.append(editor.view.dom);

    try {
      editor.view.dom.focus();
      editor.commands.insertContent("a");
      await Promise.resolve();

      expect(signals[0]?.aborted).toBeTruthy();
      expect(editor.view.dom.textContent).toBe("avalid");

      const button = document.createElement("button");
      document.body.append(button);
      button.focus();
      button.remove();

      expect(signals.at(-1)?.aborted).toBeTruthy();
      expect(editor.view.dom.textContent).toBe("a");
    } finally {
      editor.destroy();
    }
  });
});
