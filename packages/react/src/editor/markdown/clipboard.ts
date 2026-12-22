import type { Editor, Extensions } from "@tiptap/core";
import { Extension } from "@tiptap/core";
import { Fragment, Slice } from "@tiptap/pm/model";
import type { ResolvedPos } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";

import {
  createMarkdownSerializer,
  parseMarkdown,
  serializeMarkdown,
} from "./core";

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

interface EditorClipboardOptions {
  /**
   * Receives pasted text before it is inserted, without files on the clipboard. Return true to
   * claim it, such as to attach a long paste as a file. A plain paste (Mod+Shift+V) and a paste
   * into code always insert their text.
   */
  onText?: (text: string, details: { editor: Editor }) => boolean;
  /** Serialize selections with the same renderer used for export. */
  serialize?: typeof serializeMarkdown;
  /**
   * Receives pasted and dropped files. Return true to claim them. Mixed text still follows
   * normal paste/drop handling. A drop of files alone is always consumed while this is set, so
   * the browser never opens a rejected file in place of the page.
   */
  onFiles?: (
    files: readonly File[],
    details: { origin: "paste" | "drop"; editor: Editor }
  ) => boolean;
}

/**
 * Office apps copy a picture of the selection next to its text. With readable text on the
 * clipboard, a single image is that picture, not a file to attach.
 */
const isRendition = (
  data: DataTransfer,
  files: readonly File[],
  slice: Slice
) =>
  slice.size > 0 &&
  data.types.includes("text/html") &&
  files.length === 1 &&
  files[0]?.type.startsWith("image/") === true;

const markdownClipboard = Extension.create<EditorClipboardOptions>({
  name: "markdownClipboard",
  // Take precedence over Tiptap's default plain-text serializer.
  priority: 1100,
  addProseMirrorPlugins() {
    const { editor } = this;
    const { onFiles, onText, serialize = serializeMarkdown } = this.options;
    // Whether the paste being handled asked for its text as it is.
    let literal = false;

    const claimText = (data: DataTransfer | null) => {
      const plain = literal;
      literal = false;

      if (!onText || plain || !editor.isEditable) {
        return false;
      }

      if (!data || data.files.length > 0) {
        return false;
      }

      const text = data.getData("text/plain");

      return text !== "" && onText(text, { editor });
    };

    const transfer = (
      data: DataTransfer | null,
      origin: "paste" | "drop",
      slice: Slice
    ) => {
      const files = data?.files ? [...data.files] : [];

      if (!onFiles || !editor.isEditable || !data || files.length === 0) {
        return false;
      }

      if (origin === "paste" && isRendition(data, files, slice)) {
        return false;
      }

      const claimed = onFiles(files, { editor, origin });

      return slice.size === 0 && (claimed || origin === "drop");
    };

    return [
      new Plugin({
        props: {
          transformPastedText(text, plain) {
            literal = plain;

            return text;
          },
          handlePaste: (_view, event, slice) =>
            claimText(event.clipboardData) ||
            transfer(event.clipboardData, "paste", slice),
          handleDrop: (view, event, slice, moved) =>
            !moved &&
            !view.dragging &&
            transfer(event.dataTransfer, "drop", slice),
          clipboardTextParser: parseClipboard,
          clipboardTextSerializer: (slice) =>
            // oxlint-disable-next-line typescript/no-unsafe-assignment -- Fragment.toJSON returns the schema nodes as JSONContent[].
            serialize({ type: "doc", content: slice.content.toJSON() }),
        },
      }),
    ];
  },
});

// Use the same renderers as the extra nodes in the preset. Build the writer only on first copy.
const createMarkdownClipboard = (
  options: EditorClipboardOptions | undefined,
  extensions: Extensions
) => {
  if (options?.serialize || extensions.length === 0) {
    return markdownClipboard.configure(options);
  }

  let writer: typeof serializeMarkdown | undefined;

  return markdownClipboard.configure({
    ...options,
    serialize: (doc) => {
      writer ??= createMarkdownSerializer(extensions);

      return writer(doc);
    },
  });
};

export { createMarkdownClipboard };

export type { EditorClipboardOptions };
