/* Reads a TypeScript module into the declarations, imports and comments the API tables need. */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { parseSync } from "vite-plus";

/** The parts of a syntax tree read here. Its other fields are looked up by name. */
export interface Node {
  end: number;
  start: number;
  type: string;
}

export interface Module {
  /** Interfaces, type aliases and variables, by name. */
  declarations: Map<string, Node>;
  docs: Map<string, string>;
  /** Exported values, by name. */
  exported: string[];
  /** Exported types: the exported name, and the name it has in this module. */
  exportedTypes: Map<string, string>;
  file: string;
  imports: Map<string, { name: string; specifier: string }>;
  /** The JSDoc comment that ends where something starts. */
  docBefore: (start: number) => string;
  source: string;
}

const isNode = (value: unknown): value is Node =>
  value instanceof Object && "type" in value && "start" in value;

// oxlint-disable-next-line anti-slop/no-unknown-returns -- the callers below narrow what a field holds.
const fieldOf = (node: Node | undefined, field: string): unknown =>
  // oxlint-disable-next-line anti-slop/no-reflect-get -- the tree has a type for every kind of node, and this reads any of them.
  node === undefined ? undefined : Reflect.get(node, field);

export const nodeAt = (node: Node | undefined, field: string) => {
  const value = fieldOf(node, field);

  return isNode(value) ? value : undefined;
};

export const nodesAt = (node: Node | undefined, field: string) => {
  const value = fieldOf(node, field);

  return Array.isArray(value) ? value.filter(isNode) : [];
};

/** Whether a node's field holds exactly this value, such as `optional: true`. */
export const hasField = (node: Node, field: string, value: boolean | string) =>
  fieldOf(node, field) === value;

/** The name of an identifier, or the text of a string literal. */
export const nameOf = (node: Node | undefined): string => {
  const name = fieldOf(node, "name") ?? fieldOf(node, "value");

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a literal's value may be of any type, and only strings are names.
  return typeof name === "string" ? name : "";
};

const commentText = (value: string) =>
  value
    .replace(/^\*/u, "")
    .split("\n")
    .map((line) => line.replace(/^\s*\* ?/u, "").trim())
    .join(" ")
    .trim();

const readImport = (module: Module, statement: Node) => {
  const specifier = nameOf(nodeAt(statement, "source"));

  for (const entry of nodesAt(statement, "specifiers")) {
    module.imports.set(nameOf(nodeAt(entry, "local")), {
      name: nameOf(nodeAt(entry, "imported")),
      specifier,
    });
  }
};

const readVariables = (module: Module, statement: Node) => {
  for (const declarator of nodesAt(statement, "declarations")) {
    const name = nameOf(nodeAt(declarator, "id"));
    module.declarations.set(name, declarator);
    module.docs.set(name, module.docBefore(statement.start));
  }
};

const readExport = (module: Module, statement: Node) => {
  const from = nodeAt(statement, "source");

  for (const entry of nodesAt(statement, "specifiers")) {
    const exported = nameOf(nodeAt(entry, "exported"));
    const local = nameOf(nodeAt(entry, "local"));

    if (hasField(statement, "exportKind", "type")) {
      module.exportedTypes.set(exported, from === undefined ? local : exported);
    } else {
      module.exported.push(exported);
    }

    // `export { a } from "b"` reads like an import followed by an export.
    if (from !== undefined) {
      module.imports.set(exported, { name: local, specifier: nameOf(from) });
    } else if (exported !== local) {
      // `import { a } from "b"; export { a as c }` keeps the import, under the new name.
      const imported = module.imports.get(local);

      if (imported !== undefined && !module.declarations.has(exported)) {
        module.imports.set(exported, imported);
      }
    }
  }
};

const readExportAll = (module: Module, statement: Node) => {
  const specifier = nameOf(nodeAt(statement, "source"));

  if (!specifier.startsWith(".")) {
    return;
  }

  const target = [".tsx", ".ts"]
    .map((extension) =>
      path.resolve(path.dirname(module.file), `${specifier}${extension}`)
    )
    .find((candidate) => existsSync(candidate));

  if (target === undefined || target === module.file) {
    return;
  }

  const source = readModule(target);
  const names = new Set(module.exported);

  for (const entry of source.exported) {
    if (!names.has(entry)) {
      module.exported.push(entry);
      module.imports.set(entry, { name: entry, specifier });
    }
  }

  for (const [exported, local] of source.exportedTypes) {
    if (!module.exportedTypes.has(exported)) {
      module.exportedTypes.set(exported, exported);
      module.imports.set(exported, { name: local, specifier });
    }
  }
};

const readType = (module: Module, statement: Node) => {
  module.declarations.set(nameOf(nodeAt(statement, "id")), statement);
};

const readers = new Map([
  ["ExportAllDeclaration", readExportAll],
  ["ExportNamedDeclaration", readExport],
  ["ImportDeclaration", readImport],
  ["TSInterfaceDeclaration", readType],
  ["TSTypeAliasDeclaration", readType],
  ["VariableDeclaration", readVariables],
]);

const parse = (file: string): Module => {
  const source = readFileSync(file, "utf-8");
  const { comments, program } = parseSync(file, source);

  const module: Module = {
    declarations: new Map(),
    docBefore: (start) => {
      const comment = comments.findLast(
        ({ end, value }) =>
          value.startsWith("*") &&
          end <= start &&
          source.slice(end, start).trim() === ""
      );

      return comment === undefined ? "" : commentText(comment.value);
    },
    docs: new Map(),
    exported: [],
    exportedTypes: new Map(),
    imports: new Map(),
    file,
    source,
  };

  for (const statement of program.body) {
    readers.get(statement.type)?.(module, statement);
  }

  // The parts a factory builds are declared inside it.
  for (const { index, groups } of source.matchAll(
    /^ +const (?<name>[A-Z]\w*) =/gmu
  )) {
    const name = groups?.name ?? "";
    const doc = module.docBefore(source.indexOf("const", index));

    if (doc !== "" && !module.docs.has(name)) {
      module.docs.set(name, doc);
    }
  }

  return module;
};

const modules = new Map<string, Module>();

export const readModule = (file: string): Module => {
  const module = modules.get(file) ?? parse(file);
  modules.set(file, module);

  return module;
};
