import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { useEditorInstance } from "#editor/context";

import { Composer, useComposerAttachments } from "./index";

const Controls = () => {
  const editor = useEditorInstance();
  const { attachments, pasted } = useComposerAttachments();

  return (
    <>
      <Composer.Input />
      <output>{attachments.map(({ label }) => label).join(",")}</output>
      <button
        type="button"
        onClick={() => {
          editor?.commands.undo();
        }}
      >
        Undo
      </button>
      {pasted && (
        <button
          type="button"
          onClick={() => {
            pasted.insertText();
          }}
        >
          Paste as text
        </button>
      )}
    </>
  );
};

const open = async (accept?: string) => {
  render(
    <Composer.Root
      scopeKey="A"
      label="Prompt"
      attachments={{
        accept,
        upload: async (file) => await Promise.resolve(file.name),
        largePaste: { minLength: 10 },
      }}
      onSubmit={() => {}}
    >
      <Controls />
    </Composer.Root>
  );

  const input = await screen.findByRole("textbox");

  return {
    text: () => input.textContent,
    paste: async (text: string) => {
      await act(async () => {
        fireEvent.paste(input, {
          clipboardData: {
            files: [],
            getData: (type: string) => (type === "text/plain" ? text : ""),
            types: ["text/plain"],
          },
        });
        await Promise.resolve();
      });
    },
  };
};

const files = () => screen.getByRole("status").textContent;

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

describe("large pastes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("attaches long text under distinct names and leaves short text alone", async () => {
    const { paste, text } = await open();

    await paste("short");

    expect(text()).toBe("short");
    expect(files()).toBe("");

    await paste("a long enough paste");
    await paste("a long enough paste");

    expect(files()).toBe("Pasted text.txt,Pasted text 2.txt");
    expect(text()).not.toContain("enough");
  });

  it("puts the text in the file's place on request, and undoes it", async () => {
    // jsdom has no ClipboardEvent, which ProseMirror makes for a programmatic paste.
    vi.stubGlobal("ClipboardEvent", Event);
    const { paste, text } = await open();

    await paste("# not a heading");
    click("Paste as text");

    expect(files()).toBe("");
    expect(text()?.trim()).toBe("# not a heading");
    expect(screen.queryByText("Paste as text")).toBeNull();

    click("Undo");

    expect(files()).toBe("Pasted text.txt");
  });

  it("pastes the text when the draft does not take text files", async () => {
    const { paste, text } = await open("image/*");

    await paste("a long enough paste");

    expect(text()).toBe("a long enough paste");
    expect(files()).toBe("");
  });

  it("withdraws the offer once the file leaves the draft", async () => {
    const { paste } = await open();

    await paste("a long enough paste");

    expect(screen.getByText("Paste as text")).toBeTruthy();

    click("Undo");

    expect(screen.queryByText("Paste as text")).toBeNull();
  });
});
