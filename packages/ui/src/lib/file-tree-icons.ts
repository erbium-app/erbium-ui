import { iconSymbolId } from "@erbium-ui/icons";
import type { IconName } from "@erbium-ui/icons";
import { iconSymbols } from "@erbium-ui/icons/symbols";

import {
  byFileExtension,
  byFileName,
  byFileNameContains,
  fallback,
} from "./file-icons";
import type { IconRules } from "./file-icons";

/*
 * Pierre's tree draws icons from a sprite in its shadow root, which it takes as text. This is
 * apart from `file-icons` because that text is in the bundle of whatever imports it.
 */

const treeIcons = (rules: IconRules) =>
  Object.fromEntries(
    Object.entries(rules).map(([key, name]) => [key, iconSymbolId(name)])
  );

const slots = {
  "file-tree-icon-chevron": "chevron-down",
  "file-tree-icon-ellipsis": "more-horizontal",
  "file-tree-icon-file": fallback,
  "file-tree-icon-lock": "lock",
} satisfies IconRules;

const names = new Set<IconName>(
  [slots, byFileExtension, byFileName, byFileNameContains].flatMap((rules) =>
    Object.values(rules)
  )
);

const symbols = [...names].map((name) => iconSymbols[name]).join("");

const fileTreeIcons = {
  byFileExtension: treeIcons(byFileExtension),
  byFileName: treeIcons(byFileName),
  byFileNameContains: treeIcons(byFileNameContains),
  colored: false,
  remap: treeIcons(slots),
  set: "none",
  spriteSheet: `<svg xmlns="http://www.w3.org/2000/svg">${symbols}</svg>`,
} as const;

export { fileTreeIcons };
