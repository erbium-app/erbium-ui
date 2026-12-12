import { Checkbox } from "@base-ui/react/checkbox";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Editor as TiptapEditor } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { Editor } from "#editor/index";
import { createBlockEditorExtensions } from "#editor/presets/block";

const content =
  '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Write notes</p></li><li data-type="taskItem" data-checked="false"><p>Share</p></li></ul>';

const renderTasks = (editor: TiptapEditor) =>
  render(
    <Editor.Root editor={editor}>
      <Editor.Content />
    </Editor.Root>
  );

describe("Editor task items", () => {
  it("draws Base UI checkboxes and toggles a task in one undoable change", async () => {
    const editor = new TiptapEditor({
      content,
      extensions: createBlockEditorExtensions(),
    });

    const initial = editor.getJSON();

    try {
      renderTasks(editor);

      const share = await screen.findByRole("checkbox", {
        name: "Task item checkbox for Share",
      });

      expect(share.getAttribute("aria-checked")).toBe("false");

      fireEvent.click(share);

      expect(editor.state.doc.firstChild?.child(1).attrs.checked).toBeTruthy();
      expect(share.closest("li")?.dataset).toMatchObject({
        type: "taskItem",
        checked: "true",
      });

      act(() => {
        editor.commands.undo();
      });

      expect(editor.getJSON()).toStrictEqual(initial);
    } finally {
      editor.destroy();
    }
  });

  it("uses the supplied checkbox and keeps tasks unchanged in read-only", async () => {
    const editor = new TiptapEditor({
      content,
      editable: false,
      extensions: createBlockEditorExtensions({
        taskCheckbox: (props) => <Checkbox.Root {...props} data-custom="" />,
      }),
    });

    const initial = editor.getJSON();

    try {
      renderTasks(editor);

      const share = await screen.findByRole("checkbox", {
        name: "Task item checkbox for Share",
      });

      expect(share.dataset.custom).toBe("");
      expect(share.getAttribute("aria-readonly")).toBe("true");

      fireEvent.click(share);

      expect(editor.getJSON()).toStrictEqual(initial);

      act(() => {
        editor.setEditable(true);
      });

      expect(share.getAttribute("aria-readonly")).not.toBe("true");
    } finally {
      editor.destroy();
    }
  });
});
