import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { useSearchHighlight } from "#hooks/use-search-highlight";
import { findWords, matchesItem, matchesSearch } from "#lib/search-match";

const found = (text: string, query: string) =>
  findWords(text, query.split(" ")).map(({ start, end }) =>
    text.slice(start, end)
  );

describe("search matching", () => {
  it.each([
    ["ignores case", "Password", "PASS", ["Pass"]],
    ["ignores accents", "Résumé", "resume", ["Résumé"]],
    [
      "keeps a loose accent with its letter",
      "Re\u0301sume",
      "re",
      ["Re\u0301"],
    ],
    ["reads through punctuation", "Drop-down menu", "dropdown", ["Drop-down"]],
    ["finds a word of punctuation", "Path a/b", "/", ["/"]],
    [
      "finds words in any order",
      "Workspace defaults",
      "def work",
      ["Work", "def"],
    ],
    ["finds every place", "Tab table", "tab", ["Tab", "tab"]],
    ["joins matches that touch", "Password", "pass sword", ["Password"]],
    ["keeps its place after a longer letter", "ﬁne print", "print", ["print"]],
  ])("%s", (_name, text, query, expected) => {
    expect(matchesSearch(text, query)).toBeTruthy();
    expect(found(text, query)).toStrictEqual(expected);
  });

  it("needs every word, and finds everything without one", () => {
    expect(matchesSearch("Password", "pass email")).toBeFalsy();
    expect(matchesSearch("Password", "  ")).toBeTruthy();
  });

  it("reads an item by its converter, its label or its value", () => {
    const item = { label: "Berlin", value: "ber" };

    expect(matchesItem(item, "berlin")).toBeTruthy();
    expect(matchesItem("Berlin", "lin")).toBeTruthy();
    expect(matchesItem({ value: "ber" }, "ber")).toBeTruthy();
    expect(matchesItem(item, "city", () => "City")).toBeTruthy();
    expect(matchesItem(item, "ber", () => "City")).toBeFalsy();
  });
});

const Rows = ({ query, rows }: { query: string; rows: string[] }) => (
  <div ref={useSearchHighlight(query)}>
    <p>Account</p>
    {rows.map((row) => (
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- An option element holds only text.
      <div key={row} role="option" aria-selected={false}>
        <b>{row}</b>
        <kbd>A</kbd>
      </div>
    ))}
  </div>
);

describe(useSearchHighlight, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("marks what was typed in the rows alone, and keeps up with them", async () => {
    const highlights = new Map<string, Set<Range>>();
    vi.stubGlobal("CSS", { highlights });
    vi.stubGlobal("Highlight", Set);

    const marked = () =>
      [...(highlights.get("search-match") ?? [])].map(String);

    const { rerender, unmount } = render(<Rows query="a" rows={["Alpha"]} />);

    expect(marked()).toStrictEqual(["A", "a"]);

    rerender(<Rows query="a" rows={["Alpha", "Bar"]} />);
    await Promise.resolve();

    expect(marked()).toStrictEqual(["A", "a", "a"]);

    rerender(<Rows query="alp" rows={["Alpha", "Bar"]} />);

    expect(marked()).toStrictEqual(["Alp"]);

    rerender(<Rows query="" rows={["Alpha", "Bar"]} />);

    expect(marked()).toStrictEqual([]);

    rerender(<Rows query="alp" rows={["Alpha"]} />);
    unmount();

    expect(marked()).toStrictEqual([]);
  });

  it("filters without marks where the browser has no highlights", () => {
    expect(() => {
      render(<Rows query="a" rows={["Alpha"]} />);
    }).not.toThrow();
  });
});
