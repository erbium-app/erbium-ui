import type { IconName } from "./index.js";

/** One SVG element: its tag, its props as `react-native-svg` names them, and what is inside it. */
export type IconNode = [
  tag: string,
  props: Record<string, string>,
  children: IconNode[],
];

/** An icon as data. `props` belong on the `Svg` that holds the children. */
export interface NativeIcon {
  viewBox: string;
  props: Record<string, string>;
  children: IconNode[];
}

/** Every icon the app can draw: the Erbium set and its own. */
export declare const nativeIcons: Readonly<Record<IconName, NativeIcon>>;
