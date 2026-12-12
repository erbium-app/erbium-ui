import { describe, expect, it } from "vite-plus/test";

import { readPageRevision } from "./revision.server";

const page = { pageId: "notes", revision: 2, schemaVersion: 1 };
const text = { type: "text", text: "hello" };
const paragraph = { type: "paragraph", content: [text] };

describe("saved editor revisions", () => {
  it("rebuilds the canonical document and retains the acknowledged revision", () => {
    const result = readPageRevision(
      JSON.stringify({
        ...page,
        content: { type: "doc", content: [paragraph] },
      })
    );

    expect(result.revision).toBe(2);
    expect(result.doc.textContent).toBe("hello");
  });

  it.each([
    { type: "unknown" },
    { type: "heading", attrs: { level: 4 } },
    { type: "paragraph", attrs: { future: "unsupported" } },
    {
      type: "paragraph",
      content: [
        {
          ...text,
          marks: [
            { type: "link", attrs: { href: "data:text/html,untrusted" } },
          ],
        },
      ],
    },
    { type: "paragraph", content: [{ ...text, marks: [{ type: "link" }] }] },
    { type: "heading", attrs: { level: 2, extra: true } },
  ])("rejects malformed or unsupported content %j", (node) => {
    const input = JSON.stringify({
      ...page,
      content: { type: "doc", content: [node] },
    });

    expect(() => readPageRevision(input)).toThrow(Error);
  });

  it("refuses unknown versions and oversized input before ingestion", () => {
    expect(() =>
      readPageRevision(
        JSON.stringify({
          ...page,
          schemaVersion: 3,
          content: { type: "doc", content: [paragraph] },
        })
      )
    ).toThrow(Error);
    expect(() => readPageRevision("x".repeat(2_100_000))).toThrow(
      /import limit/u
    );
  });
});
