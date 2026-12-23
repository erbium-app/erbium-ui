import { describe, expect, it } from "vite-plus/test";

import { searchSource } from "#editor/suggestion/source";

import { composeComposerPlugins } from "./plugins";

const a = {
  id: "local",
  label: "Files",
  mentions: { items: [{ id: "1", label: "One", text: "A" }] },
};

describe("composer plugins", () => {
  it("isolates failed providers and resolves equal item IDs in registration order", async () => {
    const { sources } = composeComposerPlugins([
      a,
      {
        id: "offline",
        label: "Offline",
        mentions: {
          load: () => {
            throw new Error("offline");
          },
        },
      },
      {
        id: "remote",
        label: "Project",
        mentions: {
          load: ({ scopeKey }) => [{ id: "1", label: scopeKey, text: "B" }],
        },
      },
    ]);

    const source = sources["@"];

    if (!source) {
      throw new Error("Missing mention sources");
    }

    const results = await searchSource(
      source,
      { scopeKey: "work", query: "", signal: new AbortController().signal },
      () => true
    );

    expect(results.map((item) => item.label)).toStrictEqual(["One", "work"]);
    expect(results[0]?.id).not.toBe(results[1]?.id);
    expect(sources["/"]).toBeUndefined();
  });

  it("rejects ambiguous identities and competing completion owners", () => {
    expect(() => composeComposerPlugins([a, a])).toThrow("unique");

    const completion = { complete: () => null };

    expect(() =>
      composeComposerPlugins([
        { ...a, completion },
        { ...a, id: "other", completion },
      ])
    ).toThrow("completion");
  });
});
