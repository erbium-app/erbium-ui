import type { ChainedCommands, Editor } from "@tiptap/core";

import { applyBlockAction } from "./block-menu/core";
import type { EditorBlockAction } from "./block-menu/core";

/**
 * A change a part can check, run, and show as pressed. `apply` adds the change to a chain: parts
 * run it on `editor.can().chain()` to check it and on `editor.chain()` to apply it.
 */
interface EditorCommand {
  apply: (chain: ChainedCommands, editor: Editor) => ChainedCommands;
  /** Whether the selection already has the command's result. Drives pressed state. */
  isActive?: (editor: Editor) => boolean;
}

/** Whether the editor is mounted and accepts changes. */
const isEditorEditable = (editor: Editor | null): editor is Editor =>
  editor !== null && editor.isEditable && !editor.isDestroyed;

// A step that fails the chain, for commands whose extension is not registered.
const unavailable = (chain: ChainedCommands) => chain.command(() => false);

const toggleMark = (name: string): EditorCommand => ({
  apply: (chain, editor) =>
    editor.schema.marks[name] ? chain.toggleMark(name) : unavailable(chain),
  isActive: (editor) => editor.isActive(name),
});

// Turns the selected blocks into a node type. Already that type, the command applies and
// changes nothing, so a list is not toggled off.
const setBlock = (
  name: string,
  set: (chain: ChainedCommands) => ChainedCommands | undefined,
  attributes?: { level: 1 | 2 | 3 }
): EditorCommand => ({
  apply: (chain, editor) => {
    if (!editor.schema.nodes[name]) {
      return unavailable(chain);
    }

    return editor.isActive(name, attributes)
      ? chain
      : (set(chain) ?? unavailable(chain));
  },
  isActive: (editor) => editor.isActive(name, attributes),
});

const setHeading = (level: 1 | 2 | 3) =>
  setBlock("heading", (chain) => chain.setHeading?.({ level }), { level });

const blockAction = (action: EditorBlockAction): EditorCommand => ({
  apply: (chain) =>
    chain.command(({ tr, dispatch }) =>
      applyBlockAction(tr, action, dispatch !== undefined)
    ),
});

/** The commands the block preset supports. Parts take these or any other `EditorCommand`. */
const editorCommands = {
  undo: { apply: (chain) => chain.undo?.() ?? unavailable(chain) },
  redo: { apply: (chain) => chain.redo?.() ?? unavailable(chain) },
  bold: toggleMark("bold"),
  italic: toggleMark("italic"),
  underline: toggleMark("underline"),
  strike: toggleMark("strike"),
  code: toggleMark("code"),
  highlight: toggleMark("highlight"),
  paragraph: setBlock("paragraph", (chain) => chain.setParagraph?.()),
  heading1: setHeading(1),
  heading2: setHeading(2),
  heading3: setHeading(3),
  bulletList: setBlock("bulletList", (chain) => chain.toggleBulletList?.()),
  orderedList: setBlock("orderedList", (chain) => chain.toggleOrderedList?.()),
  taskList: setBlock("taskList", (chain) => chain.toggleTaskList?.()),
  blockquote: setBlock("blockquote", (chain) => chain.setBlockquote?.()),
  codeBlock: setBlock("codeBlock", (chain) => chain.setCodeBlock?.()),
  horizontalRule: {
    apply: (chain, editor) =>
      editor.schema.nodes.horizontalRule
        ? (chain.setHorizontalRule?.() ?? unavailable(chain))
        : unavailable(chain),
  },
  duplicateBlock: blockAction("duplicate"),
  deleteBlock: blockAction("delete"),
  moveBlockUp: blockAction("moveUp"),
  moveBlockDown: blockAction("moveDown"),
} satisfies Record<string, EditorCommand>;

/** Whether the command can run on an editable editor's current selection. */
const canRunEditorCommand = (editor: Editor | null, command: EditorCommand) =>
  isEditorEditable(editor) && command.apply(editor.can().chain(), editor).run();

/**
 * Runs the command in one undoable change. Pass a chain to run steps before it, such as removing
 * typed text; by default the chain focuses the editor first. Returns whether it ran.
 */
const runEditorCommand = (
  editor: Editor | null,
  command: EditorCommand,
  chain?: ChainedCommands
) => {
  if (editor === null || !canRunEditorCommand(editor, command)) {
    return false;
  }

  return command.apply(chain ?? editor.chain().focus(), editor).run();
};

export {
  canRunEditorCommand,
  editorCommands,
  isEditorEditable,
  runEditorCommand,
};

export type { EditorCommand };
