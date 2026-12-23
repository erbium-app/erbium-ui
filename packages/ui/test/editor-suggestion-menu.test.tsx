import { fireEvent, render, screen } from "@testing-library/react";
import { expect, describe, it, vi } from "vite-plus/test";

import {
  createComposerExtensions,
  Editor,
  EditorContent,
} from "#editor/editor";
import { EditorSuggestionMenu } from "#editor/editor-suggestion-menu";

describe("styled prompt suggestions", () => {
  it("chooses a file before submitting without moving focus", async () => {
    const send = vi.fn<() => void>();
    render(
      <Editor
        label="Prompt"
        extensions={createComposerExtensions({ onSubmit: send })}
      >
        <EditorContent />
        <EditorSuggestionMenu
          label="Context"
          scopeKey="workspace"
          sources={{
            "@": { items: [{ id: "file", label: "File", text: "notes.md" }] },
          }}
        />
      </Editor>
    );
    const surface = await screen.findByRole("textbox", { name: "Prompt" });
    surface.focus();
    fireEvent.paste(surface, {
      clipboardData: {
        files: [],
        types: ["text/plain"],
        getData: (type: string) => (type === "text/plain" ? "@fi" : ""),
      },
    });
    await screen.findByRole("option", { name: "File" });
    fireEvent.keyDown(surface, { key: "Enter" });

    expect(surface.textContent).toBe("notes.md");
    expect(document.activeElement).toBe(surface);
    expect(send).not.toHaveBeenCalled();

    fireEvent.keyDown(surface, { key: "Enter" });

    expect(send).toHaveBeenCalledOnce();
  });
});
