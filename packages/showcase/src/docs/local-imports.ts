import path from "node:path";

/** Whether an import stays inside this package: a sibling path, or a `#` alias from package.json. */
export const isLocalImport = (specifier: string): boolean =>
  specifier.startsWith(".") || specifier.startsWith("#");

const aliasedImport =
  /(?<before>\b(?:from |import |import\()")#(?<aliased>[^"\n]+)"/gu;

// The formatter parts aliases from siblings; once rewritten both are relative.
const relativeImportGap =
  /(?<line>from "\.[^"\n]+";)\n\n(?=import [^;"]+"\.)/gu;

/**
 * Rewrites a showcase file's `#` aliases as relative paths. The files are copied into other
 * projects, which keep the folder layout but not this package's aliases.
 *
 * @param source - The file's text.
 * @param file - Its path below the showcase root, e.g. "src/button/variants/overview.tsx".
 * @returns The text with relative imports.
 */
export const withRelativeImports = (source: string, file: string): string =>
  source
    .replaceAll(
      aliasedImport,
      (_statement, before: string, aliased: string) => {
        const relative = path.posix.relative(
          path.posix.dirname(file),
          `src/${aliased.replace(/\.tsx$/u, "")}`
        );

        return `${before}${relative.startsWith(".") ? "" : "./"}${relative}"`;
      }
    )
    .replaceAll(relativeImportGap, "$<line>\n");
