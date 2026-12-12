import { readBlockDocument } from "@erbium-ui/react/editor/schema";
import { Schema } from "effect";

const strict = { onExcessProperty: "error" } as const;

const envelope = Schema.fromJsonString(
  Schema.Struct({
    pageId: Schema.NonEmptyString,
    revision: Schema.Int.check(Schema.isGreaterThan(0)),
    schemaVersion: Schema.Literal(1),
    content: Schema.Unknown,
  })
);

const decodeRevision = Schema.decodeUnknownSync(envelope, strict);

const mark = Schema.Struct({
  type: Schema.NonEmptyString,
  attrs: Schema.optional(Schema.JsonObject),
});

const decodeNode = Schema.decodeUnknownSync(
  Schema.Struct({
    ...mark.fields,
    content: Schema.optional(Schema.Array(Schema.Unknown)),
    text: Schema.optional(Schema.NonEmptyString),
    marks: Schema.optional(Schema.Array(mark)),
  }),
  strict
);

const safeHref = (href: string) => {
  if (/\s|\\/u.test(href)) {
    return false;
  }

  if (/^(?:#|\/(?!\/)|\.\.?\/|\?)/u.test(href)) {
    return true;
  }

  return /^(?:https?:\/\/|mailto:)/iu.test(href) && URL.canParse(href);
};

const nullableText = Schema.optional(Schema.NullOr(Schema.String));

const attributes = new Map<string, Schema.Decoder<unknown>>([
  ["heading", Schema.Struct({ level: Schema.Literals([1, 2, 3]) })],
  ["taskItem", Schema.Struct({ checked: Schema.Boolean })],
  [
    "orderedList",
    Schema.Struct({
      start: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
      type: nullableText,
    }),
  ],
  [
    "codeBlock",
    Schema.Struct({
      language: Schema.NullOr(
        Schema.String.check(Schema.isPattern(/^[\w+#.-]{1,64}$/u))
      ),
    }),
  ],
  [
    "link",
    Schema.Struct({
      href: Schema.String.check(Schema.makeFilter(safeHref)),
      target: nullableText,
      rel: nullableText,
      class: nullableText,
      title: nullableText,
    }),
  ],
]);

const checkAttrs = ({ type, attrs }: typeof mark.Type) => {
  if (!attrs && type !== "link") {
    return;
  }

  const schema = attributes.get(type);

  if (!schema) {
    throw new TypeError("Unsupported block or link attributes");
  }

  Schema.decodeUnknownSync(schema, strict)(attrs);
};

type PageContent = Parameters<typeof readBlockDocument>[0];

const readNode = (
  node: ReturnType<typeof decodeNode>,
  depth: number
): PageContent => {
  if (
    depth > 64 ||
    (node.type === "text") !== (node.text !== undefined) ||
    (node.text !== undefined && node.content !== undefined)
  ) {
    throw new TypeError("Invalid or excessively nested page");
  }

  checkAttrs(node);

  for (const entry of node.marks ?? []) {
    checkAttrs(entry);
  }

  const { content, marks, ...fields } = node;

  return {
    ...fields,
    ...(marks && { marks: [...marks] }),
    ...(content && {
      content: content.map((child) => readNode(decodeNode(child), depth + 1)),
    }),
  };
};

/** Only consume a revision read back from the authoritative store. */
const readPageRevision = (json: string) => {
  if (new TextEncoder().encode(json).length > 2 * 1024 * 1024) {
    throw new RangeError("Page exceeds the 2 MiB import limit");
  }

  const { pageId, revision, content } = decodeRevision(json);
  const doc = readBlockDocument(readNode(decodeNode(content), 0));

  return { pageId, revision, doc };
};

export { readPageRevision };
