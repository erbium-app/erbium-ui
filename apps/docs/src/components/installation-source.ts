import { withInstalledImports } from "@erbium/showcase/docs/install";

interface RegistryFiles {
  files: { content: string }[];
}

const load = async (item: string) => {
  const response = await fetch(`/r/ui/${item}.json`);

  if (!response.ok) {
    throw new Error(`Registry item ${item} is unavailable`);
  }

  // oxlint-disable-next-line typescript/no-unsafe-assignment -- the site serves this file from its own build, whose registry items all have files with content.
  const { files }: RegistryFiles = await response.json();
  const [file] = files;

  if (file === undefined) {
    throw new Error(`Registry item ${item} has no file`);
  }

  return withInstalledImports(file.content);
};

const sources = new Map<string, Promise<string | null>>();

/**
 * The source of a one-file registry item, as it reads once installed. Loaded once and shared, so
 * it is stable to read while rendering. A failure is `null`, and the next reader tries again.
 */
// oxlint-disable-next-line typescript/promise-function-async -- `use` needs the same promise on every render; an async function would wrap it in a new one.
export const registrySource = (item: string): Promise<string | null> => {
  const loading = sources.get(item);

  if (loading !== undefined) {
    return loading;
  }

  const source = load(item).catch(() => {
    sources.delete(item);

    return null;
  });

  sources.set(item, source);

  return source;
};
