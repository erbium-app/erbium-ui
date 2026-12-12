import type { Editor, Range } from "@tiptap/core";

import type { EditorCommand } from "#editor/core";

// A can() chain normally skips deleteRange. Apply the deletion only to its
// temporary transaction so that commands see the actual insertion point.
const canChoose = (editor: Editor, range: Range, command: EditorCommand) => {
  const preview = editor
    .can()
    .chain()
    .command(({ tr }) => {
      tr.delete(range.from, range.to);

      return true;
    });

  return command.apply(preview, editor).run();
};

// Tiptap dispatches a chain even if one of its commands returned false.
// Run the nested chain on the shared transaction, then commit only on success.
const applyChoice = (editor: Editor, range: Range, command: EditorCommand) => {
  const pending = editor.chain();
  let applied = false;

  pending.command(({ chain }) => {
    applied = command.apply(chain().deleteRange(range), editor).run();

    return applied;
  });

  if (applied) {
    pending.focus().run();
  }
};

export { applyChoice, canChoose };
