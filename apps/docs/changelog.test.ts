import { describe, expect, it } from "vite-plus/test";

import { buildChangelog } from "./changelog.ts";
import type { Commit } from "./commits.ts";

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
  cliBumps: { hash: string; version: string }[] = []
) =>
  buildChangelog({
    bumps: { cli: cliBumps, react },
    notes: new Map(notes),
    commits,
    pages,
  });

/** The part of the changelog under one version. */
const sectionOf = (markdown: string, version: string) =>
  markdown.split("## ").find((part) => part.startsWith(`v${version}`)) ?? "";

describe(buildChangelog, () => {
  it("puts a registry change under the version current at its commit", () => {
    const { changed, markdown } = build([
      first,
      commit("a", "feat(button): add a size", button),
      second,
      commit("b", "fix(button): center the icon", button),
    ]);

    expect(sectionOf(markdown, "0.1.0")).toContain(
      "**New**\n\n- Add a size. [Button](/docs/components/button)"
    );
    expect(sectionOf(markdown, "0.2.0")).toContain("- Center the icon.");
    expect(changed).toHaveLength(2);
  });

  it("holds a package change until the version that publishes it", () => {
    const { changed, markdown } = build([
      first,
      commit("a", "feat(slider): add marks", slider),
      second,
      commit("b", "fix(slider): round steps", slider, button),
    ]);

    expect(sectionOf(markdown, "0.1.0")).not.toContain("Add marks");
    expect(sectionOf(markdown, "0.2.0")).toContain("Add marks");
    expect(markdown).not.toContain("Round steps");
    expect(changed).toStrictEqual([
      { date: "2026-12-10T09:00:00+01:00", href: "/docs/react/slider" },
    ]);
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

  it("reports notes for a version that was never set", () => {
    expect(build([first, second], [["9.0.0", "Soon."]]).unknown).toStrictEqual([
      "9.0.0",
    ]);
  });
});
