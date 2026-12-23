export { iconNames } from "./generated/names.js";

/*
 * Without the Vite plugin, icons point at a sprite in the page, which `IconSprite` mounts. The
 * plugin in ./vite.js replaces this module with one that points at a sprite file.
 */

/** @param {string} name - The icon name. */
export const iconSymbolId = (name) => `erbium-icon-${name}`;

/** @param {string} name - The icon name. */
export const iconHref = (name) => `#${iconSymbolId(name)}`;
