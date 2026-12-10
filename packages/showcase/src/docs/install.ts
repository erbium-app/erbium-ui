/*
 * Where registry files go with the default shadcn aliases. Each folder keeps its name under the
 * source root, except that `ui` sits in `components`.
 */

/** Where a registry file installs: `@ui/button.tsx` is `components/ui/button.tsx`. */
export const installPath = (target: string): string =>
  target.replace(/^@ui\//u, "components/ui/").replace(/^@/u, "");

/** How an installed file is imported: `components/ui/button.tsx` is `@/components/ui/button`. */
export const installedImport = (path: string): string =>
  `@/${path.replace(/\.[jt]sx?$/u, "")}`;

/**
 * Rewrites a registry file's imports as installing it does. The registry names blocks and the
 * editor inside `components`, and charts outside it.
 */
export const withInstalledImports = (source: string): string =>
  source.replaceAll(
    /"@\/registry\/erbium\/(?<path>[^"\n]+)"/gu,
    (_specifier, path: string) =>
      `"${installedImport(
        path
          .replace(/^components\/(?=(?:blocks|editor)\/)/u, "")
          .replace(/^(?:charts|ui)\//u, "components/$&")
      )}"`
  );
