import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor } from "../../index";
import { createBlockEditorExtensions } from "../../presets/block";

const extensions = createBlockEditorExtensions();

describe("Editor block drag handle", () => {
  it("shows a native draggable grip on block hover and hides it in read-only mode", async () => {
    const { rerender } = render(
      <Editor.Root
        defaultContent="<p>First block</p>"
        extensions={extensions}
        label="Document"
      >
        <Editor.Content />
        <Editor.BlockDragHandle>Grip</Editor.BlockDragHandle>
      </Editor.Root>
    );

    const block = await screen.findByText("First block");
    const grip = await screen.findByText("Grip");
    const handle = grip.closest<HTMLElement>("[draggable=true]");
    expect(handle?.style.visibility).toBe("hidden");

    const originalHitTest = Object.getOwnPropertyDescriptor(
      document,
      "elementsFromPoint"
    );

    Object.defineProperty(document, "elementsFromPoint", {
      configurable: true,
      value: () => [block],
    });
    vi.spyOn(block, "getBoundingClientRect").mockReturnValue(
      new DOMRect(48, 16, 200, 30)
    );

    try {
      fireEvent.mouseMove(block, { clientX: 80, clientY: 28 });

      await waitFor(() => {
        expect(handle?.style.visibility).toBe("");
      });
    } finally {
      if (originalHitTest) {
        Object.defineProperty(document, "elementsFromPoint", originalHitTest);
      } else {
        Reflect.deleteProperty(document, "elementsFromPoint");
      }
    }

    const surface = screen.getByRole("textbox", { name: "Document" });
    fireEvent.dragEnd(grip);

    await waitFor(() => {
      expect(document.activeElement).toBe(surface);
    });

    rerender(
      <Editor.Root
        defaultContent="<p>First block</p>"
        extensions={extensions}
        label="Document"
        readOnly
      >
        <Editor.Content />
        <Editor.BlockDragHandle>Grip</Editor.BlockDragHandle>
      </Editor.Root>
    );

    await waitFor(() => {
      expect(handle?.style.visibility).toBe("hidden");
    });
  });
});
