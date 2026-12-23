import type { ErbiumIconName } from "./generated/names.js";

export type { ErbiumIconName } from "./generated/names.js";

/** The icons an app adds, by name. The Vite plugin fills it in from `icons.gen.d.ts`. */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- Apps add to it by declaration merging, which a type alias cannot do.
export interface OwnIcons {}

/** Set by the Vite plugin when it leaves the Erbium set out. */
// oxlint-disable-next-line typescript/no-empty-interface, typescript/no-empty-object-type -- As above.
export interface IconOptions {}

type BaseIconName = IconOptions extends { base: false }
  ? never
  : ErbiumIconName;

/** Every icon the app can draw: the Erbium set and its own. */
// oxlint-disable-next-line typescript/no-redundant-type-constituents -- `OwnIcons` is empty only until an app's icons fill it in.
export type IconName = BaseIconName | keyof OwnIcons;

/** The names of every icon, in order. */
export declare const iconNames: readonly IconName[];

/** What a `<use>` element points at to draw an icon. */
export declare const iconHref: (name: IconName) => string;

/** The id of an icon's symbol inside the sprite. */
export declare const iconSymbolId: (name: IconName) => string;
