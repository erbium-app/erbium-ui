import { readFile } from "node:fs/promises";
import path from "node:path";

import { publishRevisions } from "@erbium-ui/cli/src/publish";

import { nativeSources } from "./native-registry.mjs";

/** @typedef {import("vite-plus").Plugin} Plugin */
/** @typedef {import("vite-plus").Connect.NextFunction} NextFunction */
/** @typedef {import("node:http").ServerResponse} ServerResponse */

const root = import.meta.dirname;
const registryFile = /^[\w-]+\.json$/u;

/** @type {Record<string, string>} */
const registries = {
  "/r/native/": path.resolve(root, "../../packages/ui-native/public/r"),
  "/r/examples/": path.resolve(root, "../../packages/showcase/public/r"),
  "/r/ui/": path.resolve(root, "../../packages/ui/public/r"),
};

/**
 * Sends one registry file, or hands the request on when it cannot be read.
 * @param {string} file - The absolute file path.
 * @param {ServerResponse} response - The dev server response.
 * @param {NextFunction} next - Passes the request to the next middleware.
 * @returns {Promise<void>} Settles once the response is sent or handed on.
 */
const serve = async (file, response, next) => {
  /** @type {Buffer} */
  let content;

  try {
    content = await readFile(file);
  } catch {
    next();

    return;
  }

  response.setHeader("Content-Type", "application/json");
  response.end(content);
};

/** @returns {Plugin} Serves the UI and example registries in development. */
export const registryPlugin = () => ({
  async configureServer(server) {
    const versions = path.resolve(root, ".cache/registry");

    await Promise.all([
      publishRevisions(path.join(versions, "erbium"), false),
      publishRevisions(path.join(versions, "native"), false, nativeSources),
    ]);
    server.middlewares.use((request, response, next) => {
      const [pathname = ""] = request.url?.split("?") ?? [];

      const revisionFile =
        /^\/r\/(?<file>(?:erbium|native)\/(?:(?:index|history)\.json|revisions\/[a-f0-9]{64}\.json))$/u.exec(
          pathname
        )?.groups?.file;

      if (revisionFile === undefined) {
        next();

        return;
      }

      void serve(path.join(versions, revisionFile), response, next);
    });
    server.middlewares.use((request, response, next) => {
      const [pathname = ""] = request.url?.split("?") ?? [];

      const prefix = Object.keys(registries).find((candidate) =>
        pathname.startsWith(candidate)
      );

      if (prefix === undefined) {
        next();

        return;
      }

      const filename = pathname.slice(prefix.length);

      if (!registryFile.test(filename)) {
        next();

        return;
      }

      void serve(path.join(registries[prefix] ?? "", filename), response, next);
    });
  },
  name: "erbium-registry",
});
