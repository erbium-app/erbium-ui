/* The parts of Node the manifest test uses. Node's own types clash with React Native's globals. */
declare module "node:fs" {
  interface Entry {
    isDirectory: () => boolean;
    name: string;
  }

  export const existsSync: (path: string) => boolean;
  export const readFileSync: (path: string, encoding: "utf-8") => string;
  export function readdirSync(
    path: string,
    options: { encoding: "utf-8"; recursive: true }
  ): string[];
  export function readdirSync(
    path: string,
    options: { withFileTypes: true }
  ): Entry[];
}

declare module "node:path" {
  const path: {
    dirname: (path: string) => string;
    join: (...paths: string[]) => string;
  };

  export default path;
}
