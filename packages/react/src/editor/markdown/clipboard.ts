import { Extension } from "@tiptap/core";
import { Fragment, Slice } from "@tiptap/pm/model";
import type { ResolvedPos } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";

import { parseMarkdown, serializeMarkdown } from "./core";

const literalText = (text: string, context: ResolvedPos) => {
  const { schema } = context.doc.type;
  const marks = context.marks();

  const lines = text
    .split(/\r\n?|\n/u)
    .map((line) =>
      schema.node(
        "paragraph",
        null,
        line ? schema.text(line, marks) : undefined
      )
    );

  return Slice.maxOpen(Fragment.fromArray(lines));
};

const parseClipboard = (text: string, context: ResolvedPos, plain: boolean) => {
  if (plain || context.marks().some((mark) => mark.type.spec.code === true)) {
    return literalText(text, context);
  }

  const doc = parseMarkdown(text, context.doc.type.schema);

  if (!doc) {
    return literalText(text, context);
  }

  // Open prose at the cursor. Keep headings and containers closed so a
  // single heading or list pasted into an empty paragraph retains its type.
  const start = doc.firstChild?.type.name === "paragraph" ? 1 : 0;
  const end = doc.lastChild?.type.name === "paragraph" ? 1 : 0;

  return new Slice(doc.content, start, end);
};

const markdownClipboard = Extension.create({
  name: "markdownClipboard",
  // Take precedence over Tiptap's default plain-text serializer.
  priority: 1100,
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          clipboardTextParser: parseClipboard,
          clipboardTextSerializer: (slice) =>
            // oxlint-disable-next-line typescript/no-unsafe-assignment -- Fragment.toJSON returns the schema nodes as JSONContent[].
            serializeMarkdown({ type: "doc", content: slice.content.toJSON() }),
        },
      }),
    ];
  },
});

export { markdownClipboard };
