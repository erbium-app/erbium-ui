import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vite-plus/test";

import { EditorSuggestionMenu, useEditorInstance } from "#editor/index";

import {
  Composer,
  useComposerAttachments,
  useComposerActions,
  useComposerAvailability,
  useComposerSubmission,
} from "./index";
import type { ComposerMessage } from "./index";

const Availability = () => <output>{useComposerAvailability()}</output>;

const Controls = () => {
  const editor = useEditorInstance();
  const { insertText } = useComposerActions();
  const { attachments, remove, rejected } = useComposerAttachments();
  const availability = useComposerAvailability();
  const submission = useComposerSubmission();

  return (
    <>
      <Composer.Input />
      <Composer.Suggestions>
        <EditorSuggestionMenu.Popup>
          <EditorSuggestionMenu.List aria-label="Resources" />
        </EditorSuggestionMenu.Popup>
      </Composer.Suggestions>
      <button
        type="button"
        onClick={() => {
          editor?.view.dom.focus();
          insertText("@");
        }}
      >
        Mention
      </button>
      <button
        type="button"
        onClick={() => {
          editor?.commands.undo();
        }}
      >
        Undo
      </button>
      {attachments.map((file) => (
        <button
          type="button"
          key={file.id}
          onClick={() => {
            remove(file);
          }}
        >
          Remove {file.label}
        </button>
      ))}
      <output>{rejected.map((item) => item.reason).join(",")}</output>
      <output>{availability}</output>
      <output>{submission.kind}</output>
      <Composer.Submit>Send</Composer.Submit>
    </>
  );
};

const drop = (...files: File[]) =>
  fireEvent.drop(document.body, {
    dataTransfer: { types: ["Files"], items: [], files },
  });

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

const upload = async (file: File) =>
  await Promise.resolve(`remote-${file.name}`);

const fixture = (onSubmit: (message: ComposerMessage) => void) => (
  <Composer.Root
    label="Draft"
    scopeKey="files"
    attachments={{ upload, target: "page", accept: ".md" }}
    onSubmit={onSubmit}
  >
    <Controls />
  </Composer.Root>
);

describe("headless composer files", () => {
  it("blocks restored attachments without a manager", async () => {
    const send = vi.fn<() => void>();
    const attachment = { scope: "files", id: "1", kind: "file", label: "a.md" };
    render(
      <Composer.Root
        label="Draft"
        scopeKey="files"
        onSubmit={send}
        defaultValue={{
          type: "doc",
          attrs: { attachments: [attachment] },
          content: [
            { type: "paragraph", content: [{ type: "text", text: "Hello" }] },
          ],
        }}
      >
        <Composer.Input />
        <Availability />
      </Composer.Root>
    );
    await screen.findByText("missing-attachment");
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    expect(send).not.toHaveBeenCalled();
  });

  it("restores mentions and captured upload results after removing and undoing", async () => {
    const send = vi.fn<(message: ComposerMessage) => void>();
    render(fixture(send));
    const input = await screen.findByRole("textbox");
    drop(new File(["x"], "notes.md"));
    await screen.findByText("Remove notes.md");
    click("Mention");
    await screen.findByRole("option", { name: "notes.md" });
    fireEvent.keyDown(input, { key: "Tab" });
    click("Remove notes.md");
    expect(input.textContent?.trim()).toBe("");
    // ProseMirror scrolls to the restored selection. jsdom has no range layout.
    Object.assign(Range.prototype, {
      getBoundingClientRect: () => input.getBoundingClientRect(),
      getClientRects: () => input.getClientRects(),
    });

    try {
      click("Undo");
    } finally {
      Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
      Reflect.deleteProperty(Range.prototype, "getClientRects");
    }

    await screen.findByText("ready");
    click("Send");
    await waitFor(() => {
      expect(send).toHaveBeenCalledOnce();
    });
    const message = send.mock.calls[0]?.[0];
    expect(message?.markdown.trim()).toBe("@notes.md");
    expect(message?.references).toMatchObject([
      { attached: true, mentioned: true },
    ]);
    expect(message?.attachments).toMatchObject([
      { label: "notes.md", result: "remote-notes.md" },
    ]);
  });

  it("refreshes open results without remounting the list or losing selection", async () => {
    render(fixture(() => {}));
    const input = await screen.findByRole("textbox");
    drop(new File(["x"], "one.md"), new File(["y"], "two.md"));
    await screen.findByText("Remove one.md");
    click("Mention");
    const list = await screen.findByRole("listbox");
    await screen.findByRole("option", { name: "two.md" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    drop(new File(["z"], "three.md"));
    await screen.findByRole("option", { name: "three.md" });
    expect(screen.getByRole("listbox")).toBe(list);
    expect(
      screen
        .getByRole("option", { name: "two.md" })
        .getAttribute("aria-selected")
    ).toBe("true");
    click("Remove two.md");
    await waitFor(() => {
      expect(screen.queryByRole("option", { name: "two.md" })).toBeNull();
    });
  });

  it("preserves structured rejection reasons and clears them with a successful draft", async () => {
    render(fixture(() => {}));
    await screen.findByRole("textbox");
    const file = new File(["x"], "notes.md");
    drop(file, file, new File(["a"], "image.jpg"));
    await screen.findByText("type,duplicate");
    click("Mention");
    await screen.findByRole("option");
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    click("Send");
    await waitFor(() => {
      expect(screen.queryByText("type,duplicate")).toBeNull();
    });
    expect(screen.queryByText("Remove notes.md")).toBeNull();
  });

  it("keeps failed simple submissions editable and respects the submit shortcut", async () => {
    const send = vi
      .fn<(message: ComposerMessage) => Promise<void>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(undefined);

    render(
      <Composer.Root
        label="Draft"
        scopeKey="test"
        defaultValue="<p>Hello</p>"
        submitOn="mod-enter"
        attachments={{ upload }}
        onSubmit={send}
      >
        <Controls />
      </Composer.Root>
    );
    const input = await screen.findByRole("textbox");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(send).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });
    await screen.findByText("rejected");
    expect(input.textContent).toContain("Hello");
    click("Send");
    await waitFor(() => {
      expect(screen.getByRole("textbox").textContent).toBe("");
    });
    expect(send).toHaveBeenCalledTimes(2);
  });
});
