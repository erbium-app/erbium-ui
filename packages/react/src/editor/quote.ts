import { closeHistory } from "@tiptap/pm/history";
import { TextSelection } from "@tiptap/pm/state";

import type { EditorCommand } from "./core";

/**
 * Quotes text at the end of the document, one paragraph per line, with the caret in a new
 * paragraph below it, as its own Undo step. A trailing empty paragraph, such as an empty draft's,
 * makes way for the quote. It fails without blockquotes in the schema or text to quote.
 */
const insertEditorQuote = (text: string): EditorCommand => ({
  apply: (chain, editor) => {
    const { blockquote, paragraph } = editor.schema.nodes;
    const lines = text.trim().split(/\r\n?|\n/u);

    if (!blockquote || !paragraph || lines.join("").trim() === "") {
      return chain.command(() => false);
    }

    return chain.command(({ tr }) => {
      const quote = blockquote.create(
        null,
        lines.map((line) =>
          paragraph.create(null, line === "" ? null : editor.schema.text(line))
        )
      );

      const { doc } = tr;
      const last = doc.lastChild;

      const from =
        last?.isTextblock === true && last.content.size === 0
          ? doc.content.size - last.nodeSize
          : doc.content.size;

      closeHistory(tr);
      tr.replaceWith(from, doc.content.size, [quote, paragraph.create()]);
      tr.setSelection(TextSelection.create(tr.doc, tr.doc.content.size - 1));
      tr.scrollIntoView();

      return true;
    });
  },
});

export { insertEditorQuote };
