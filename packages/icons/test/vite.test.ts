import {
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import * as Schema from "effect/Schema";
import { build, createServer } from "vite-plus";
import type { InlineConfig, ViteDevServer } from "vite-plus";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vite-plus/test";

import { icons } from "#vite";
import type { IconsOptions } from "#vite";

const rocket = `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path id="a" d="M1 1h2"/></svg>`;
const ownCheck = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M7 7h7"/></svg>`;

const entry = `
import { iconHref, iconNames } from "@erbium-ui/icons";
export const href = iconHref("check");
export const names = iconNames;
`;

let root = "";

/** Copies SVG files into the app, by path below it. */
const addIcons = async (files: Record<string, string>) => {
  await Promise.all(
    Object.entries(files).map(async ([file, source]) => {
      const destination = path.join(root, file);

      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, source);
    })
  );
};

const ownIcons = {
  "src/icons/brands/check.svg": ownCheck,
  "src/icons/ui/rocket-01.svg": rocket,
};

const configure = (options?: IconsOptions): InlineConfig => ({
  cacheDir: ".cache",
  configFile: false,
  logLevel: "silent",
  plugins: [icons(options)],
  root,
});

const bundle = async (options?: IconsOptions, ssr = false) => {
  const result = await build({
    build: {
      ssr,
      minify: false,
      rolldownOptions: {
        input: path.join(root, "main.js"),
        preserveEntrySignatures: "strict",
      },
      write: false,
    },
    ...configure(options),
  });

  if (!("output" in result)) {
    throw new Error("Expected one output from one input.");
  }

  const { output } = result;

  const code = output
    .flatMap((file) => (file.type === "chunk" ? [file.code] : []))
    .join("\n");

  const sprites = output.flatMap((file) =>
    file.type === "asset" && file.fileName.endsWith(".svg") ? [file] : []
  );

  return { code, sprites };
};

const types = async () =>
  await readFile(path.join(root, "src/icons.gen.d.ts"), "utf-8");

const isApp = Schema.is(
  Schema.Struct({ href: Schema.String, names: Schema.Array(Schema.String) })
);

const load = async (server: ViteDevServer) => {
  const module: unknown = await server.ssrLoadModule("/main.js");

  if (!isApp(module)) {
    throw new Error("Expected the exports of main.js.");
  }

  return module;
};

/** The markup of one icon after a build. */
const symbolOf = async (file: string, source: string) => {
  await addIcons({ [`src/icons/${file}`]: source });
  const { sprites } = await bundle({ base: false });

  return sprites[0]?.source.toString() ?? "";
};

const svg = (content: string, attributes = 'viewBox="0 0 24 24"') =>
  `<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${content}</svg>`;

describe(icons, () => {
  beforeEach(async () => {
    // The dev server reports real paths, and macOS links its temporary folder.
    root = await realpath(await mkdtemp(path.join(tmpdir(), "erbium-icons-")));
    await writeFile(path.join(root, "main.js"), entry);
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });

  describe("a build", () => {
    it("serves the Erbium set as one hashed file and keeps artwork out of scripts", async () => {
      const { code, sprites } = await bundle();

      expect(sprites).toHaveLength(1);
      expect(sprites[0]?.fileName).toMatch(/^assets\/sprite-[\w-]+\.svg$/u);
      expect(sprites[0]?.source.toString()).toContain('id="erbium-icon-check"');
      expect(code).toContain(`/${sprites[0]?.fileName}`);
      expect(code).not.toContain("<symbol");
    });

    it("gives the server the URL the browser gets", async () => {
      await addIcons(ownIcons);
      const [client, ssr] = [await bundle(), await bundle({}, true)];
      const file = client.sprites[0]?.fileName ?? "missing";

      expect(client.code).toContain(`/${file}`);
      expect(ssr.code).toContain(`/${file}`);
    });

    it("keeps a sprite below Vite's inline limit as a file", async () => {
      // Browsers do not draw `<use>` from a data URL.
      await addIcons(ownIcons);
      const { code, sprites } = await bundle({ base: false });

      expect(sprites).toHaveLength(1);
      expect(code).not.toContain("data:image");
    });

    it("adds the files in src/icons and lets them replace Erbium's", async () => {
      await addIcons(ownIcons);
      const { sprites } = await bundle();
      const sprite = sprites[0]?.source.toString() ?? "";

      expect(sprite).toContain('id="erbium-icon-rocket-01"');
      expect(sprite).toContain('id="erbium-icon-chevron-down"');
      expect(sprite.match(/id="erbium-icon-check"/gu)).toHaveLength(1);
      expect(sprite).toContain('viewBox="0 0 32 32"');
    });

    it("types only the app's own icons", async () => {
      await addIcons(ownIcons);
      await bundle();

      await expect(types()).resolves
        .toBe(`// Generated by @erbium-ui/icons/vite. Do not edit.
import "@erbium-ui/icons";

declare module "@erbium-ui/icons" {
  interface OwnIcons {
    "check": true;
    "rocket-01": true;
  }
}
`);
    });

    it("writes no types without own icons", async () => {
      await bundle();

      await expect(types()).rejects.toThrow(/ENOENT/u);
    });

    it("leaves the Erbium set out on request", async () => {
      await addIcons(ownIcons);
      const { sprites } = await bundle({ base: false });

      expect(sprites[0]?.source.toString()).not.toContain("chevron-down");
      await expect(types()).resolves.toContain("base: false;");
    });
  });

  describe("a monorepo", () => {
    it("finds the icons of the Erbium package an app uses", async () => {
      const app = path.join(root, "apps/web");

      await addIcons({
        ...ownIcons,
        "apps/web/main.js": entry,
        "apps/web/package.json": '{ "dependencies": { "@acme/ui": "*" } }',
        "apps/web/src/icons/ui/check.svg": rocket,
        "packages/other/src/icons/ui/ignored.svg": rocket,
        "packages/ui/.erbium/lock.json": "{}",
        "packages/ui/package.json": '{ "devDependencies": { "other": "*" } }',
        "packages/ui/src/icons/ui/check.svg": ownCheck,
        "packages/ui/src/icons/ui/shared.svg": rocket,
      });

      await mkdir(path.join(root, "node_modules/@acme"), { recursive: true });

      await symlink(
        path.join(root, "packages/ui"),
        path.join(root, "node_modules/@acme/ui")
      );

      await symlink(
        path.join(root, "packages/other"),
        path.join(root, "node_modules/other")
      );

      root = app;

      const { sprites } = await bundle();
      const sprite = sprites[0]?.source.toString() ?? "";
      const own = await types();

      const shared = await readFile(
        path.join(app, "../../packages/ui/src/icons.gen.d.ts"),
        "utf-8"
      );

      root = path.join(app, "../..");

      expect(sprite).toContain('id="erbium-icon-shared"');
      expect(sprite).not.toContain("ignored");
      // The app's own file wins over the package's.
      expect(sprite).not.toContain('viewBox="0 0 32 32"');
      expect(own).toContain('"shared": true;');
      expect(shared).toContain('"shared": true;');
    });
  });

  describe("artwork copied from elsewhere", () => {
    it("takes the color and stroke width of the text around it in ui", async () => {
      const symbol = await symbolOf(
        "ui/a.svg",
        svg(
          '<path stroke="#141B34" stroke-width="2" d="M1 1h2"/>',
          'viewBox="0 0 24 24" fill="none" color="#000"'
        )
      );

      expect(symbol).toContain('stroke="currentColor"');
      expect(symbol).toContain("stroke-width: var(--icon-stroke-width, 2)");
      expect(symbol).toContain('fill="none"');
      expect(symbol).not.toContain("#");
    });

    it("colors shapes that name no color", async () => {
      await expect(
        symbolOf("ui/a.svg", svg('<path d="M1 1h2"/>'))
      ).resolves.toContain('fill="currentColor"');
    });

    it("reads colors from a stylesheet", async () => {
      const symbol = await symbolOf(
        "ui/a.svg",
        svg('<style>.a{fill:#123456}</style><path class="a" d="M1 1h2"/>')
      );

      expect(symbol).not.toContain("#123456");
      expect(symbol).toContain("currentColor");
    });

    it("ignores the paint of clip paths, which design tools add", async () => {
      const symbol = await symbolOf(
        "ui/a.svg",
        svg(
          '<g clip-path="url(#b)"><path fill="black" d="M1 1h2"/></g><defs><clipPath id="b"><rect width="24" height="24" fill="white"/></clipPath></defs>'
        )
      );

      expect(symbol).toContain('<path fill="currentColor"');
      expect(symbol).toContain("url(#erbium-icon-a__b)");
    });

    it.each([
      ["several colors in ui", "ui/a.svg"],
      ["any color in another folder", "brands/a.svg"],
    ])("keeps %s", async (_case, file) => {
      const source =
        file === "ui/a.svg"
          ? '<path fill="#ff0000" d="M1 1h2"/><path fill="#00ff00" d="M2 2h2"/>'
          : '<path fill="#ff0000" d="M1 1h2"/>';

      const symbol = await symbolOf(file, svg(source));

      expect(symbol).toContain('fill="#ff0000"');
      expect(symbol).not.toContain("currentColor");
    });

    it("makes a missing viewBox from the size", async () => {
      await expect(
        symbolOf("ui/a.svg", svg("<path/>", 'width="20px" height="16"'))
      ).resolves.toContain('viewBox="0 0 20 16"');
    });
  });

  describe("mistakes", () => {
    it("names a folder that does not exist", async () => {
      await expect(bundle({ dir: "missing" })).rejects.toThrow(
        /`dir` is not a folder/u
      );
    });

    it.each([
      ["ui/RocketLaunch_01.svg", rocket, /to rocket-launch-01\.svg/u],
      ["brands/rocket-01.svg", rocket, /Two icons are named rocket-01/u],
      ["ui/no-box.svg", "<svg><path/></svg>", /Expected a viewBox/u],
    ])("rejects %s", async (file, source, message) => {
      await addIcons({ ...ownIcons, [`src/icons/${file}`]: source });

      await expect(bundle()).rejects.toThrow(message);
    });

    it("needs some icons", async () => {
      await expect(bundle({ base: false })).rejects.toThrow(/leaves no icons/u);
    });
  });

  describe("the dev server", () => {
    it("serves the sprite and picks up a copied file", async () => {
      await addIcons(ownIcons);

      const server = await createServer({
        ...configure(),
        server: { host: "127.0.0.1", port: 0 },
      });

      onTestFinished(async () => {
        await server.close();
      });

      await server.listen();

      const reload = vi.spyOn(server.environments.client.hot, "send");
      const before = await load(server);
      const origin = server.resolvedUrls?.local[0] ?? "";

      const sprite = async () => {
        const response = await fetch(new URL(before.href, origin));

        return await response.text();
      };

      expect(before.names).toContain("rocket-01");
      await expect(sprite()).resolves.toContain('id="erbium-icon-rocket-01"');

      await addIcons({ "src/icons/ui/satellite.svg": rocket });

      await vi.waitFor(
        () => {
          expect(reload).toHaveBeenCalledWith({ type: "full-reload" });
        },
        { timeout: 5000 }
      );

      const after = await load(server);

      expect(after.names).toContain("satellite");
      await expect(sprite()).resolves.toContain('id="erbium-icon-satellite"');
      await expect(types()).resolves.toContain('"satellite": true;');
    });
  });
});
