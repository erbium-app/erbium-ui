import { describe, expect, it } from "vite-plus/test";

import {
  buildChangelog,
  readMissingNotes,
  readNotes,
  recentPages,
} from "./changelog";
import { packagesChanged } from "./commits";
import type { Commit } from "./commits";

const button = "packages/ui/src/components/button.tsx";
const slider = "packages/react/src/slider/parts.tsx";
const cli = "packages/cli/src/index.ts";

const pages = [
  { href: "/docs/components/button", sources: [button], title: "Button" },
  {
    href: "/docs/react/slider",
    sources: ["packages/react/src/slider/"],
    title: "Slider primitive",
  },
];

const commit = (hash: string, subject: string, ...files: string[]): Commit => ({
  date: "2026-12-10T09:00:00+01:00",
  files,
  hash,
  subject,
});

const react = [
  { hash: "v1", version: "0.1.0" },
  { hash: "v2", version: "0.2.0" },
];

const first = commit("v1", "chore: release", "packages/react/package.json");
const second = commit("v2", "chore: release", "packages/react/package.json");

const build = (
  commits: Commit[],
  notes: [string, string][] = [],
  cliBumps: { hash: string; version: string }[] = [],
  icons: { hash: string; version: string }[] = []
) =>
  buildChangelog({
    bumps: { cli: cliBumps, fonts: [], icons, react },
    notes: new Map(notes),
    commits,
    pages,
  });

/** The part of the changelog under one version. */
const sectionOf = (markdown: string, version: string) =>
  markdown.split("## ").find((part) => part.startsWith(`v${version}`)) ?? "";

describe(packagesChanged, () => {
  it("counts the shared logic for both packages that bundle it", () => {
    expect(
      packagesChanged(["packages/core/src/stepper/index.ts"])
    ).toStrictEqual(["react", "react-native"]);
    expect(
      packagesChanged(["packages/core/src/stepper/index.test.ts"])
    ).toStrictEqual([]);
  });
});

describe(buildChangelog, () => {
  it("does not hold a change back for a package that had no version yet", () => {
    const glyphs = "packages/icons/src/generated/index.js";

    const { markdown } = build(
      [
        first,
        commit("a", "feat(button): add an icon", button, glyphs),
        second,
        commit("i1", "chore: publish the icons", "packages/icons/package.json"),
        commit("b", "feat(icons): add a glyph", glyphs),
      ],
      [],
      [],
      [{ hash: "i1", version: "0.1.0" }]
    );

    expect(sectionOf(markdown, "0.1.0")).toContain("Add an icon.");
    expect(markdown).not.toContain("Add a glyph");
  });

  it("puts a registry change under the version current at its commit", () => {
    const { markdown } = build([
      first,
      commit("a", "feat(button): add a size", button),
      second,
      commit("b", "fix(button): center the icon", button),
    ]);

    expect(sectionOf(markdown, "0.1.0")).toContain(
      "**New**\n\n- Add a size. [Button](/docs/components/button)"
    );
    expect(sectionOf(markdown, "0.2.0")).toContain("- Center the icon.");
  });

  it("holds a package change until the version that publishes it", () => {
    const { markdown } = build([
      first,
      commit("a", "feat(slider): add marks", slider),
      second,
      commit("b", "fix(slider): round steps", slider, button),
    ]);

    expect(sectionOf(markdown, "0.1.0")).not.toContain("Add marks");
    expect(sectionOf(markdown, "0.2.0")).toContain("Add marks");
    expect(markdown).not.toContain("Round steps");
  });

  it("lists a CLI change once the CLI publishes it", () => {
    const change = commit("a", "feat(cli): list changes", cli);

    const bump = commit(
      "c1",
      "chore(cli): release",
      "packages/cli/package.json"
    );

    expect(build([first, second, change]).markdown).not.toContain(
      "List changes"
    );
    expect(
      sectionOf(
        build(
          [first, second, change, bump],
          [],
          [{ hash: "c1", version: "0.2.0" }]
        ).markdown,
        "0.2.0"
      )
    ).toContain("List changes");
  });

  it("leaves out commits that change nothing for users", () => {
    const { markdown } = build([
      commit("z", "feat(button): start", button),
      first,
      second,
      commit("a", "refactor(button): rename a helper", button),
      commit(
        "b",
        "fix(slider): steady a test",
        "packages/react/src/slider/core.test.ts"
      ),
      commit("c", "feat: release workflow", "packages/react/README.md"),
    ]);

    expect(markdown).toBe("## v0.2.0 · 2026-12-10\n\n## v0.1.0 · 2026-12-10");
  });

  it("requires upgrade notes for a breaking change", () => {
    const commits = [
      first,
      second,
      commit("a", "refactor(button)!: drop the size", button),
    ];

    expect(() => build(commits)).toThrow("changelog/0.2.0.md");
    expect(build(commits, [["0.2.0", "Use `density`."]]).markdown).toContain(
      "Use `density`.\n\n**Breaking changes**\n\n- Drop the size."
    );
  });

  it("reports as news only what a commit adds to a page it names", () => {
    const { news } = build([
      first,
      second,
      commit("a", "feat(button): add a size", button),
      commit("b", "fix(button): center the icon", button),
      commit("c", "feat(tooltip): follow the pointer", button),
      commit("d", "feat(ui): draw the button as one surface", button),
      commit("e", "feat(ui): light up buttonless rows", button),
    ]);

    expect(news).toStrictEqual([
      { date: "2026-12-10T09:00:00+01:00", href: "/docs/components/button" },
      { date: "2026-12-10T09:00:00+01:00", href: "/docs/components/button" },
    ]);
  });

  it("reports notes for a version that was never set", () => {
    expect(build([first, second], [["9.0.0", "Soon."]]).unknown).toStrictEqual([
      "9.0.0",
    ]);
  });
});

describe(recentPages, () => {
  const today = Date.parse("2026-12-10");

  it("keeps the latest news of a page for a week", () => {
    expect(
      recentPages(
        [
          { date: "2026-12-01T09:00:00Z", href: "/old" },
          { date: "2026-12-05T09:00:00Z", href: "/button" },
          { date: "2026-12-08T09:00:00Z", href: "/button" },
        ],
        today
      )
    ).toStrictEqual({ "/button": [Date.parse("2026-12-08")] });
  });

  it("marks only the newest few pages", () => {
    const news = Array.from({ length: 9 }, (_, index) => ({
      date: `2026-12-09T0${String(index)}:00:00Z`,
      href: `/${String(index)}`,
    }));

    expect(Object.keys(recentPages(news, today))).toStrictEqual([
      "/8",
      "/7",
      "/6",
      "/5",
      "/4",
      "/3",
    ]);
  });
});

describe(readMissingNotes, () => {
  it("finds upgrade notes for every breaking change so far", () => {
    expect(readMissingNotes()).toStrictEqual([]);
  });
});

describe(readNotes, () => {
  it("finds no notes when the folder is missing", () => {
    expect(readNotes(new URL("no-such-folder/", import.meta.url)).size).toBe(0);
  });
});
