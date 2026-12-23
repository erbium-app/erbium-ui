import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { Editor, EditorBlockMenu, editorCommands } from "#editor/index";
import { createBlockEditorExtensions } from "#editor/presets/block";

const extensions = createBlockEditorExtensions();

const hoverBlock = async (block: HTMLElement, check: () => void) => {
  const originalHitTest = Object.getOwnPropertyDescriptor(
    document,
    "elementsFromPoint"
  );

  Object.defineProperty(document, "elementsFromPoint", {
    configurable: true,
    value: () => [block],
  });

  const bounds = vi
    .spyOn(block, "getBoundingClientRect")
    .mockReturnValue(new DOMRect(48, 16, 200, 30));

  try {
    fireEvent.mouseMove(block, { clientX: 80, clientY: 28 });
    await waitFor(check);
  } finally {
    bounds.mockRestore();

    if (originalHitTest) {
      Object.defineProperty(document, "elementsFromPoint", originalHitTest);
    } else {
      Reflect.deleteProperty(document, "elementsFromPoint");
    }
  }
};

describe("Editor block drag handle", () => {
  it("shows a native draggable grip on block hover and hides it in read-only mode", async () => {
    const { rerender } = render(
      <Editor.Root
        defaultValue="<p>First block</p>"
        extensions={extensions}
        label="Document"
      >
        <Editor.Content />
        <EditorBlockMenu.Handle>Grip</EditorBlockMenu.Handle>
      </Editor.Root>
    );

    const block = await screen.findByText("First block");
    const grip = await screen.findByText("Grip");
    const handle = grip.closest<HTMLElement>("[draggable=true]");

    expect(handle?.style.visibility).toBe("hidden");

    await hoverBlock(block, () => {
      expect(handle?.style.visibility).toBe("");
    });

    rerender(
      <Editor.Root
        defaultValue="<p>First block</p>"
        extensions={extensions}
        label="Document"
        readOnly
      >
        <Editor.Content />
        <EditorBlockMenu.Handle>Grip</EditorBlockMenu.Handle>
      </Editor.Root>
    );

    await waitFor(() => {
      expect(handle?.style.visibility).toBe("hidden");
    });
  });

  it("opens on click and applies actions to the hovered block", async () => {
    render(
      <Editor.Root
        defaultValue="<p>First block</p><p>Second block</p>"
        extensions={extensions}
        label="Document"
      >
        <Editor.Content />
        <EditorBlockMenu.Handle>
          <EditorBlockMenu.Root>
            <EditorBlockMenu.Trigger>Block options</EditorBlockMenu.Trigger>
            <EditorBlockMenu.Portal>
              <EditorBlockMenu.Positioner>
                <EditorBlockMenu.Popup>
                  <EditorBlockMenu.Item command={editorCommands.duplicateBlock}>
                    Duplicate
                  </EditorBlockMenu.Item>
                </EditorBlockMenu.Popup>
              </EditorBlockMenu.Positioner>
            </EditorBlockMenu.Portal>
          </EditorBlockMenu.Root>
        </EditorBlockMenu.Handle>
      </Editor.Root>
    );

    const block = await screen.findByText("Second block");
    const trigger = screen.getByText("Block options");
    await hoverBlock(block, () => {
      expect(
        trigger.closest<HTMLElement>("[draggable=true]")?.style.visibility
      ).toBe("");
    });

    fireEvent.pointerDown(trigger, { pointerType: "mouse" });
    fireEvent.mouseDown(trigger);

    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.mouseUp(trigger);
    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole("menuitem", { name: "Duplicate" }));

    expect(screen.getAllByText("Second block")).toHaveLength(2);
    expect(screen.getAllByText("First block")).toHaveLength(1);
  });
});
