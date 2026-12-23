import { realpath, stat } from "node:fs/promises";
import path from "node:path";

import { readIfPresent } from "./svg.js";

/**
 * @param {string} directory - A path.
 * @returns {Promise<boolean>} Whether a folder is there.
 */
export const isDirectory = async (directory) => {
  try {
    const entry = await stat(directory);

    return entry.isDirectory();
  } catch {
    return false;
  }
};

/**
 * @param {string} directory - A package's folder.
 * @returns {Promise<string[]>} The names of the packages it depends on.
 */
const dependenciesOf = async (directory) => {
  const source = await readIfPresent(path.join(directory, "package.json"));

  /** @type {{ dependencies?: Record<string, string>, devDependencies?: Record<string, string> }} */
  const manifest = JSON.parse(source ?? "{}");

  return Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
};

/**
 * Finds a dependency the way Node does, and keeps it only when it is source in this repository: a
 * package manager links those from `node_modules` to their own folder.
 * @param {string} name - The package name.
 * @param {string} from - The folder of the package that depends on it.
 * @returns {Promise<string | undefined>} Its folder.
 */
const findLinked = async (name, from) => {
  const linked = path.join(from, "node_modules", name);

  if (await isDirectory(linked)) {
    const directory = await realpath(linked);

    return directory.split(path.sep).includes("node_modules")
      ? undefined
      : directory;
  }

  const parent = path.dirname(from);

  return parent === from ? undefined : await findLinked(name, parent);
};

/**
 * Finds the packages with Erbium components that an app uses from its own repository. The CLI
 * leaves `.erbium/lock.json` in each.
 * @param {string} root - The app's folder.
 * @returns {Promise<string[]>} Their folders, with what a package depends on before it.
 */
export const findErbiumPackages = async (root) => {
  const seen = new Set([await realpath(root)]);

  /**
   * @param {string} directory - A package's folder.
   * @returns {Promise<string[]>} The Erbium packages below it.
   */
  const visit = async (directory) => {
    const names = await dependenciesOf(directory);

    const linked = await Promise.all(
      names.map(async (name) => await findLinked(name, directory))
    );

    /** @type {string[]} */
    const found = [];

    // One at a time: `seen` has to hold what earlier packages found.
    // oxlint-disable react-doctor/async-await-in-loop, no-await-in-loop
    for (const dependency of linked) {
      if (dependency === undefined || seen.has(dependency)) {
        continue;
      }

      seen.add(dependency);

      found.push(...(await visit(dependency)));

      const lock = path.join(dependency, ".erbium/lock.json");

      if ((await readIfPresent(lock)) !== null) {
        found.push(dependency);
      }
    }

    // oxlint-enable react-doctor/async-await-in-loop, no-await-in-loop

    return found;
  };

  return await visit(root);
};
