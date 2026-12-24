/*
 * The files `useFonts` from expo-font loads, by the family names the native theme uses. The key,
 * the file name and the PostScript name inside the file agree, so iOS and Android find the same
 * face whether the files are loaded at run time or embedded with the expo-font config plugin.
 */
export const fonts = {
  "ErbiumSans-Bold": require("./ErbiumSans-Bold.ttf"),
  "ErbiumSans-Medium": require("./ErbiumSans-Medium.ttf"),
  "ErbiumSans-Regular": require("./ErbiumSans-Regular.ttf"),
  "ErbiumSans-SemiBold": require("./ErbiumSans-SemiBold.ttf"),
  "PaperMono-Medium": require("./PaperMono-Medium.ttf"),
  "PaperMono-Regular": require("./PaperMono-Regular.ttf"),
};
