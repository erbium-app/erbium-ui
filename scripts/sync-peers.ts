/// <reference types="node" />

/*
 * Moves peer ranges with the workspace catalog. `taze` updates what the packages are built with and
 * leaves `peerDependencies`, which would publish the version before. `vp run update` runs this
 * after it.
 *
 * A `~` range follows the catalog exactly. A `^` range moves only when the catalog leaves the
 * versions it accepts. Floors such as `>=19` are a choice, and stay.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import rootPackage from "#package.json" with { type: "json" };
import fontsPackage from "#packages/fonts/package.json" with { type: "json" };
import iconsPackage from "#packages/icons/package.json" with { type: "json" };
import reactPackage from "#packages/react/package.json" with { type: "json" };
import uiPackage from "#packages/ui/package.json" with { type: "json" };

interface Manifest {
  name: string;
  peerDependencies?: Record<string, string>;
}

const manifests = {
  fonts: fontsPackage,
  icons: iconsPackage,
  react: reactPackage,
  ui: uiPackage,
} satisfies Record<string, Manifest>;

const catalog: Partial<Record<string, string>> = rootPackage.workspaces.catalog;

const root = path.dirname(import.meta.dirname);

const version =
  /^[~^]?(?<exact>(?<major>\d+)\.(?<minor>\d+)\.\d+(?:-[\w.-]+)?)$/u;

/** The range a package should ask for, given the catalog's version of the same dependency. */
export const peerRange = (range: string, built: string) => {
  const [operator] = range;
  const wanted = version.exec(built)?.groups;
  const current = version.exec(range)?.groups;

  if (wanted === undefined || current === undefined) {
    return range;
  }

  if (operator === "~") {
    return `~${wanted.exact}`;
  }

  const sameLine =
    current.major === wanted.major &&
    (current.major !== "0" || current.minor === wanted.minor);

  return operator === "^" && !sameLine ? `^${wanted.exact}` : range;
};

/** Returns a line for each range that differed, and saves them when asked to. */
export const syncPeers = (write: boolean) =>
  Object.entries<Manifest>(manifests).flatMap(([folder, manifest]) => {
    const peers = { ...manifest.peerDependencies };

    const changes = Object.entries(peers).flatMap(([name, range]) => {
      const next = peerRange(range, catalog[name] ?? "");

      if (next === range) {
        return [];
      }

      peers[name] = next;

      return [`${manifest.name}: ${name} ${range} -> ${next}`];
    });

    if (write && changes.length > 0) {
      // Spread over what was read, so every other field keeps its place.
      writeFileSync(
        path.join(root, "packages", folder, "package.json"),
        `${JSON.stringify({ ...manifest, peerDependencies: peers }, null, 2)}\n`
      );
    }

    return changes;
  });

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const changes = syncPeers(true);

  process.stdout.write(
    changes.length === 0
      ? "Peer ranges match the catalog.\n"
      : `${changes.join("\n")}\nA changed peer in a published package needs a new version and upgrade notes.\n`
  );
}
