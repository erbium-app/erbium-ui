import { Extension, getSchema } from "@tiptap/core";
import { describe, expect, it } from "vite-plus/test";

import { createBlockSchema } from "#editor/schema/block";

import { createBlockEditorExtensions } from "./block";

describe("block preset", () => {
  it("keeps the document schema independent of the checkbox view and editing plugins", () => {
    const plain = getSchema(createBlockSchema());
    const interactive = getSchema(createBlockEditorExtensions());

    const documentSpec = (schema: typeof plain) => ({
      nodes: Object.values(schema.nodes).map(({ name, spec }) => ({
        name,
        content: spec.content,
        attrs: spec.attrs,
      })),
      marks: Object.values(schema.marks).map(({ name, spec }) => ({
        name,
        attrs: spec.attrs,
      })),
    });

    expect(documentSpec(interactive)).toStrictEqual(documentSpec(plain));
  });

  it("isolates extra extensions between editors", () => {
    const extra = Extension.create({ name: "extra" });

    expect(createBlockEditorExtensions({ extensions: [extra] })).toContain(
      extra
    );
    expect(createBlockEditorExtensions()).not.toContain(extra);
  });
});
