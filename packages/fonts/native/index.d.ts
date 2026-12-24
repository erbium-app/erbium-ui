/** The families of the native theme. */
export type NativeFontFamily =
  | "ErbiumSans-Bold"
  | "ErbiumSans-Medium"
  | "ErbiumSans-Regular"
  | "ErbiumSans-SemiBold"
  | "PaperMono-Medium"
  | "PaperMono-Regular";

/** Font assets by family name, for `useFonts` or `loadAsync` from `expo-font`. */
export declare const fonts: Record<NativeFontFamily, number>;
