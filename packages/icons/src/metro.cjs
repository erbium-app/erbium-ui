const { execFileSync } = require("node:child_process");
const { existsSync, mkdirSync, watch } = require("node:fs");
const path = require("node:path");

const ownEntry = "@erbium-ui/icons/own";

/**
 * Lets an app draw its own SVG files with `Icon`: copy a file into the icon folder and use its
 * name. Files under `ui/` follow the text colour; the rest stay as drawn.
 * @param {import("./metro.d.ts").MetroConfig} config - The Metro config.
 * @param {import("./metro.d.ts").IconsOptions} [options] - Where the app's icons are.
 * @returns {import("./metro.d.ts").MetroConfig} The config with the icons in it.
 */
const withErbiumIcons = (config, { dir = "src/icons" } = {}) => {
  const directory = path.resolve(config.projectRoot ?? process.cwd(), dir);
  const generated = path.join(path.dirname(directory), "icons.gen.js");

  // Metro reads its config before it can wait for anything, so the build runs to the end here.
  const build = () => {
    execFileSync(
      process.execPath,
      [path.join(__dirname, "build-own.js"), directory],
      {
        stdio: "inherit",
      }
    );
  };

  build();

  if (
    process.env.NODE_ENV !== "production" &&
    process.env.CI === undefined &&
    process.argv.includes("start")
  ) {
    mkdirSync(directory, { recursive: true });

    /** @type {NodeJS.Timeout | undefined} */
    let pending;

    watch(directory, { recursive: true }, () => {
      clearTimeout(pending);
      pending = setTimeout(() => {
        try {
          build();
        } catch {
          // The child process already printed what is wrong with the file.
        }
      }, 100);
    }).unref();
  }

  const resolveRequest = config.resolver?.resolveRequest;

  return {
    ...config,
    resolver: {
      ...config.resolver,
      /** @type {(context: any, moduleName: string, platform: string | null) => unknown} */
      resolveRequest: (context, moduleName, platform) => {
        if (moduleName === ownEntry && existsSync(generated)) {
          return { filePath: generated, type: "sourceFile" };
        }

        return (resolveRequest ?? context.resolveRequest)(
          context,
          moduleName,
          platform
        );
      },
    },
  };
};

module.exports = { withErbiumIcons };
