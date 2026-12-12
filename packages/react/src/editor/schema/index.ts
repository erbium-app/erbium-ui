import type { JSONContent } from "@tiptap/core";
import { getSchema } from "@tiptap/core";

import { createBlockSchema } from "./block";

const schema = getSchema(createBlockSchema());

/** Rebuild a structurally valid block document without creating an editor or a DOM. */
const readBlockDocument = (json: JSONContent) => {
  const doc = schema.nodeFromJSON(json);

  if (doc.type !== schema.topNodeType) {
    throw new TypeError("Expected a complete editor document");
  }

  doc.check();

  return doc;
};

export { readBlockDocument };
