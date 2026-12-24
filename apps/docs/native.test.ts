import { describe, expect, it } from "vite-plus/test";

import { docsCatalog, nativeCatalog } from "./content-plugin";
import { componentApi, primitiveApi } from "./native-api";
import { nativeMarkdown } from "./native-pages";
import { readModule } from "./native-source";

const pages = nativeCatalog();
const root = new URL("../../", import.meta.url).pathname;

const headings = (markdown: string) =>
  new Set(
    [...markdown.matchAll(/^### (?<name>.+)$/gmu)].flatMap(
      ({ groups }) => groups?.name ?? []
    )
  );

describe("native API tables", () => {
  it.each(pages.filter(({ kind }) => kind === "component"))(
    "lists everything $name exports",
    ({ name, source = "" }) => {
      const listed = headings(componentApi(name));

      const exported = readModule(`${root}${source}`).exported.filter(
        (entry) => /^[A-Z]+[a-z]/u.test(entry) && !entry.endsWith("Context")
      );

      expect(
        exported.filter(
          (entry) =>
            !listed.has(entry) &&
            ![...listed].some((heading) => heading.startsWith(`${entry}.`))
        )
      ).toStrictEqual([]);
    }
  );

  it("follows a prop to where it is declared", () => {
    const button = componentApi("button");

    expect(button).toContain("| `loadingLabel` | `string` |");
    expect(button).toContain("React Native’s `Pressable`");
  });

  it("spells out the values of a named type", () => {
    expect(componentApi("button")).toMatch(/\| `variant` \| `"\w+" \\\| "/u);
    expect(componentApi("button")).toMatch(/\| `size` \| `"/u);
    expect(componentApi("badge")).not.toContain("keyof typeof");
  });

  it("keeps the names a part has in its own namespace", () => {
    expect(primitiveApi("context-menu")).toMatch(
      /### ContextMenu\.Portal\n\n(?:.+\n\n)?\| Prop/u
    );
    expect(primitiveApi("menu")).toContain("### Menu.SubmenuTrigger");
    expect(primitiveApi("table")).toMatch(
      /### Table\.Row\n\nTakes the props of React Native’s `View`/u
    );
  });
});

describe("native pages", () => {
  it.each(pages.filter(({ kind }) => kind === "primitive"))(
    "$name shows only parts that exist",
    (page) => {
      const markdown = nativeMarkdown(page, "");
      const [anatomy = ""] = /```tsx\n[\s\S]*?```/u.exec(markdown) ?? [];
      const listed = headings(markdown);

      const parts = [...anatomy.matchAll(/<(?<part>[A-Z]\w+\.\w+)/gu)].flatMap(
        ({ groups }) => groups?.part ?? []
      );

      expect(parts.filter((part) => !listed.has(part))).toStrictEqual([]);
    }
  );

  it("prints examples as an app that installed the components has them", () => {
    const button = pages.find(({ href }) => href.endsWith("components/button"));
    const markdown = button === undefined ? "" : nativeMarkdown(button, "");

    expect(markdown).toContain('from "@/components/ui/button"');
    expect(markdown).not.toContain("@erbium/ui-native");
  });

  it("switches only to web pages that exist", () => {
    const { components, guides } = docsCatalog();
    const web = new Set([...components, ...guides].map(({ href }) => href));

    expect(
      pages.filter(
        ({ counterpart }) => counterpart !== undefined && !web.has(counterpart)
      )
    ).toStrictEqual([]);
    expect(
      pages.find(({ href }) => href === "/docs/native/components/dialog")
        ?.counterpart
    ).toBe("/docs/components/dialog");
  });
});
