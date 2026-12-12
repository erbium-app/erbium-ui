import type { Extensions, JSONContent } from "@tiptap/core";
import { MarkdownManager } from "@tiptap/markdown";
import type { Node, Schema } from "@tiptap/pm/model";
import { Marked } from "marked";

import { createBlockSchema } from "#editor/schema/block";

const skipToken = (): undefined => {
  // Marked treats an absent token as text. Returning false would run its default tokenizer.
};

let manager: MarkdownManager | undefined;

// Install tokenizers once, on a private lexer. Clipboard text cannot opt into HTML.
const createManager = (extensions: Extensions) => {
  const lexer = new Marked({
    breaks: true,
    tokenizer: {
      html: skipToken,
      tag: skipToken,
      table: skipToken,
    },
  });

  return new MarkdownManager({
    extensions: [...createBlockSchema(), ...extensions],
    // @ts-expect-error Tiptap 3.35 types the callable export but uses only Marked instance methods and Lexer.
    marked: lexer,
  });
};

const markdown = () => {
  manager ??= createManager([]);

  return manager;
};

/** Use the same extension renderers for clipboard text and explicit export. Parsing stays on the base dialect. */
const createMarkdownSerializer = (extensions: Extensions) => {
  const writer = createManager(extensions);

  return (doc: JSONContent) => writer.serialize(doc);
};

const serializeMarkdown = (doc: JSONContent) => markdown().serialize(doc);

const parseMarkdown = (text: string, schema: Schema): Node | null => {
  // Keep unsupported image syntax intact until the preset has an image node.
  if (text.includes("![") || !text.trim()) {
    return null;
  }

  try {
    const doc = schema.nodeFromJSON(markdown().parse(text));
    doc.check();
    let valid = true;

    doc.descendants((node) => {
      if (node.type.name === "heading" && Number(node.attrs.level) > 3) {
        valid = false;
      }

      for (const mark of node.marks) {
        if (
          mark.type.name === "link" &&
          !/^(?:https?:\/\/|mailto:|#|\/(?!\/))/iu.test(String(mark.attrs.href))
        ) {
          valid = false;
        }
      }
    });

    return valid ? doc : null;
  } catch {
    // Invalid or unsupported input must remain available as literal text.
    return null;
  }
};

export { createMarkdownSerializer, parseMarkdown, serializeMarkdown };
