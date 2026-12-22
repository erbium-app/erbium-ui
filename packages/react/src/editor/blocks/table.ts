import type { ChainedCommands } from "@tiptap/core";
import { TableKit } from "@tiptap/extension-table";

import type { EditorCommand } from "#editor/core";

const tableBlocks = [TableKit.configure({ table: { resizable: false } })];

const tableCommand = (
  apply: (chain: ChainedCommands) => ChainedCommands
): EditorCommand => ({
  apply: (chain, editor) =>
    editor.schema.nodes.table ? apply(chain) : chain.command(() => false),
});

/** Changes to the table around the caret. None of them runs outside a table. */
const editorTableCommands = {
  addRowBefore: tableCommand((chain) => chain.addRowBefore()),
  addRowAfter: tableCommand((chain) => chain.addRowAfter()),
  deleteRow: tableCommand((chain) => chain.deleteRow()),
  addColumnBefore: tableCommand((chain) => chain.addColumnBefore()),
  addColumnAfter: tableCommand((chain) => chain.addColumnAfter()),
  deleteColumn: tableCommand((chain) => chain.deleteColumn()),
  toggleHeaderRow: tableCommand((chain) => chain.toggleHeaderRow()),
  deleteTable: tableCommand((chain) => chain.deleteTable()),
} satisfies Record<string, EditorCommand>;

export { editorTableCommands, tableBlocks };
