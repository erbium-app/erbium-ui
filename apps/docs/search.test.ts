import { describe, expect, it } from "vite-plus/test";

import { docsCatalog } from "./content-plugin";
import { markdownSections, searchIndex } from "./search-index";
import { createSearch } from "./src/content/search";

const page = (title: string, description = "") => ({
  description,
  title,
  href: `/${title.toLowerCase()}`,
  platform: "Web",
  section: "Components",
});

const search = createSearch(
  [
    page("Card", "A surface."),
    page("Dialog", "A modal window."),
    page("Toast", "A short message."),
  ],
  {
    "/card": [
      { id: "footer", text: "Holds the dialog’s buttons.", title: "Footer" },
    ],
    "/dialog": [
      { id: "", text: "Blocks the page.", title: "" },
      { id: "focus", text: "Focus returns to the trigger.", title: "Focus" },
      {
        id: "scrolling",
        text: "Long content scrolls inside the panel while the header stays, and focus stays within it.",
        title: "Scrolling",
      },
    ],
    "/toast": ["One", "Two", "Three", "Four"].map((title) => ({
      id: title.toLowerCase(),
      text: "Stacks above the page.",
      title,
    })),
  }
);

const outline = (query: string) =>
  search(query).map(({ matches, page: { title } }) => [
    title,
    ...matches.map((match) => match.id),
  ]);

describe("the search palette", () => {
  it.each([
    [
      "a page's name before a mention of it",
      "dialog",
      [["Dialog"], ["Card", "footer"]],
    ],
    ["a heading before its text", "focus", [["Dialog", "focus", "scrolling"]]],
    [
      "words split between a page and what is on it",
      "dialog scroll",
      [["Dialog", "scrolling"]],
    ],
    ["an introduction, as the page itself", "blocks", [["Dialog"]]],
    ["nothing when a word is missing", "dialog zebra", []],
    ["nothing without a query", " ", []],
  ])("finds %s", (_name, query, expected) => {
    expect(outline(query)).toStrictEqual(expected);
  });

  it("quotes the text that matched, and counts what it leaves out", () => {
    const [dialog] = search("header");

    expect(dialog?.matches[0]?.excerpt).toContain("header");

    const [toast] = search("stacks");

    expect(toast?.matches).toHaveLength(3);
    expect(toast?.more).toBe(1);
  });
});

describe("the search index", () => {
  it("splits a page at its linked headings and leaves out code", () => {
    expect(
      markdownSections(
        "Intro.\n\n## Usage\n\nPress `Esc`.\n\n```tsx\nsecret\n```\n\n#### Deep\n\n- One\n- Two\n\n## API\n\n| Prop |\n| --- |\n| size |"
      )
    ).toStrictEqual([
      { id: "", text: "Intro.", title: "" },
      { id: "usage", text: "Press Esc. Deep One Two", title: "Usage" },
      { id: "api", text: "Prop size", title: "API" },
    ]);
  });

  it("finds what is on the real pages, quickly", () => {
    const { components } = docsCatalog();

    const index = searchIndex(
      components.map(({ file, hasShowcase, href, name }) => ({
        file,
        href,
        showcase: hasShowcase ? name : undefined,
      })),
      {}
    );

    const real = createSearch(
      components.map((entry) => ({ ...entry, platform: "Web" })),
      index
    );

    expect(real("sidebar")[0]?.page.title).toBe("Sidebar");
    expect(
      real("sidebar search")[0]?.matches.map(({ title }) => title)
    ).toContain("Search");
    // Every page would otherwise be a dead link in the palette.
    expect(
      Object.values(index).filter((sections) => sections.length === 0)
    ).toStrictEqual([]);
  });
});
