/** The folder each install target names, under the source root, with the default shadcn aliases. */
const folders = new Map([
  ["@blocks", "blocks"],
  ["@components", "components"],
  ["@editor", "editor"],
  ["@hooks", "hooks"],
  ["@lib", "lib"],
  ["@ui", "components/ui"],
]);

/**
 * Where a registry file installs, from the source root: `@ui/button.tsx` is
 * `components/ui/button.tsx`.
 */
export const installPath = (target: string): string => {
  const [alias = "", ...rest] = target.split("/");
  const folder = folders.get(alias);

  if (folder === undefined || rest.length === 0) {
    throw new Error(`Unknown install target ${target}`);
  }

  return [folder, ...rest].join("/");
};

/** How an installed file is imported: `components/ui/button.tsx` is `@/components/ui/button`. */
export const installedImport = (path: string): string =>
  `@/${path.replace(/\.tsx?$/u, "")}`;

const canonicalImport =
  /"@\/registry\/erbium\/(?<group>ui|components\/(?:blocks|editor)|components|hooks|lib|charts)\/(?<name>[^"\n]+)"/gu;

/** Where each group of the registry's own import paths is imported from. */
const groups = new Map([
  ["charts", "components/charts"],
  ["components", "components"],
  ["components/blocks", "blocks"],
  ["components/editor", "editor"],
  ["hooks", "hooks"],
  ["lib", "lib"],
  ["ui", "components/ui"],
]);

/**
 * Rewrites a registry file's imports to the default shadcn aliases, as installing it does. Some
 * end in `.js` or `.jsx` to tell a class module from its component; a copied file needs neither.
 */
export const withInstalledImports = (source: string): string =>
  source.replaceAll(
    canonicalImport,
    (specifier, group: string, name: string) => {
      const folder = groups.get(group);

      if (folder === undefined) {
        throw new Error(`Unknown registry import ${specifier}`);
      }

      return `"@/${folder}/${name.replace(/\.jsx?$/u, "")}"`;
    }
  );
