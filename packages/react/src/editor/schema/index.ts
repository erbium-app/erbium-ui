import type { Extensions, JSONContent } from "@tiptap/core";
import { getSchema } from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";

import { createBlockSchema } from "./block";

const noExtensions: Extensions = [];

const schemas = new WeakMap<Extensions, Schema>();

// Building a schema is slow next to reading a document, so each list of nodes gets one.
const schemaOf = (extensions: Extensions) => {
  const schema =
    schemas.get(extensions) ??
    getSchema([...createBlockSchema(), ...extensions]);

  schemas.set(extensions, schema);

  return schema;
};

/**
 * Rebuild a structurally valid block document without creating an editor or a DOM. Pass the
 * extensions whose nodes it may hold, such as `pageBlocks`, as one list kept outside the call.
 */
const readBlockDocument = (
  json: JSONContent,
  extensions: Extensions = noExtensions
) => {
  const schema = schemaOf(extensions);
  const doc = schema.nodeFromJSON(json);

  if (doc.type !== schema.topNodeType) {
    throw new TypeError("Expected a complete editor document");
  }

  doc.check();

  return doc;
};

export { readBlockDocument };
