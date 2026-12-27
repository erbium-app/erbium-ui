/*
 * Reads the props of the native components and primitives from their TypeScript source, so the API
 * tables on their pages are what the code says. It follows the few ways the sources compose props:
 * `extends`, `&`, `Omit`, `Pick`, `Styled` and the `…PartProps` types of @erbium-ui/react-native.
 */
import { existsSync } from "node:fs";
import path from "node:path";

import { hasField, nameOf, nodeAt, nodesAt, readModule } from "./native-source";
import type { Module, Node } from "./native-source";

const packages = path.resolve(import.meta.dirname, "../../packages");
const primitives = path.join(packages, "react-native/src");
const components = path.join(packages, "ui-native/src");
const primitivesPackage = "@erbium-ui/react-native/";
const typeAnnotation = "typeAnnotation";

interface Prop {
  defaultValue: string;
  description: string;
  name: string;
  required: boolean;
  type: string;
}

interface Props {
  /** React Native components whose props it takes as well. */
  base: Set<string>;
  own: Map<string, Prop>;
}

interface Part {
  description: string;
  props: Props;
}

const importedFile = (specifier: string, from: string) => {
  const root = from.startsWith(primitives) ? primitives : components;

  if (specifier.startsWith("#")) {
    return path.join(root, specifier.slice(1));
  }

  if (specifier.startsWith(".")) {
    return path.resolve(path.dirname(from), specifier);
  }

  return specifier.startsWith(primitivesPackage)
    ? path.join(primitives, specifier.slice(primitivesPackage.length), "index")
    : undefined;
};

/** Where an import comes from, when that is one of the two packages. */
const follow = (module: Module, name: string) => {
  const imported = module.imports.get(name);
  const target = imported && importedFile(imported.specifier, module.file);

  const file = [".tsx", ".ts"]
    .map((extension) => `${target ?? ""}${extension}`)
    .find((candidate) => existsSync(candidate));

  return imported === undefined || file === undefined
    ? undefined
    : { module: readModule(file), name: imported.name };
};

/** The element each part renders, whose props it passes on. */
const partElements = new Map([
  ["PressablePartProps", "Pressable"],
  ["TextInputPartProps", "TextInput"],
  ["TextPartProps", "Text"],
  ["ViewPartProps", "View"],
]);

const nothing = (): Props => ({ base: new Set(), own: new Map() });

const only = (element: string): Props => ({
  base: new Set([element]),
  own: new Map(),
});

const merge = (all: readonly Props[]): Props => ({
  base: new Set(all.flatMap(({ base }) => [...base])),
  own: new Map(all.flatMap(({ own }) => [...own])),
});

const literalKeys = (node: Node | undefined): string[] => {
  if (node?.type === "TSUnionType") {
    return nodesAt(node, "types").flatMap(literalKeys);
  }

  return node?.type === "TSLiteralType"
    ? [nameOf(nodeAt(node, "literal"))]
    : [];
};

const typeArguments = (node: Node) =>
  nodesAt(nodeAt(node, "typeArguments"), "params");

/** The keys of an object literal, or of the `variants` one holds under a name. */
const objectKeys = (node: Node | undefined) =>
  nodesAt(node, "properties").map((property) =>
    nameOf(nodeAt(property, "key"))
  );

const propertyOf = (node: Node | undefined, name: string) =>
  nodeAt(
    nodesAt(node, "properties").find(
      (property) => nameOf(nodeAt(property, "key")) === name
    ),
    "value"
  );

/** What a variable was set to, wherever it was declared. */
const initialValue = (module: Module, name: string): Node | undefined => {
  const declared = nodeAt(module.declarations.get(name), "init");
  // `{ … } as const` and `{ … } satisfies Record<…>`
  const value = nodeAt(declared, "expression") ?? declared;
  const source = follow(module, name);

  return (
    value ??
    (source === undefined
      ? undefined
      : initialValue(source.module, source.name))
  );
};

/** The strings a type allows, when it is a list of them under another name. */
const namedValues = (module: Module, node: Node | undefined): string[] => {
  // `keyof typeof toneClassNames`
  if (node?.type === "TSTypeOperator") {
    const query = nodeAt(node, typeAnnotation);

    return objectKeys(initialValue(module, nameOf(nodeAt(query, "exprName"))));
  }

  // `VariantProps<typeof buttonVariants>["size"]`
  if (node?.type === "TSIndexedAccessType") {
    const [query] = nodesAt(
      nodeAt(nodeAt(node, "objectType"), "typeArguments"),
      "params"
    );

    const variants = initialValue(module, nameOf(nodeAt(query, "exprName")));
    const [, options] = nodesAt(variants, "arguments");
    const variant = nameOf(nodeAt(nodeAt(node, "indexType"), "literal"));

    return objectKeys(propertyOf(propertyOf(options, "variants"), variant));
  }

  if (node?.type !== "TSTypeReference") {
    return literalKeys(node).filter(Boolean);
  }

  const name = nameOf(nodeAt(node, "typeName"));

  if (name === "NonNullable") {
    return namedValues(module, typeArguments(node)[0]);
  }

  const alias = module.declarations.get(name);

  if (alias?.type === "TSTypeAliasDeclaration") {
    return namedValues(module, nodeAt(alias, typeAnnotation));
  }

  const source = follow(module, name);
  const target = source?.module.declarations.get(source.name);

  return source === undefined || target?.type !== "TSTypeAliasDeclaration"
    ? []
    : namedValues(source.module, nodeAt(target, typeAnnotation));
};

const withoutUndefined = (annotation: Node | undefined) => {
  const members = nodesAt(annotation, "types").filter(
    ({ type }) => type !== "TSUndefinedKeyword"
  );

  return annotation?.type === "TSUnionType" && members.length === 1
    ? members[0]
    : annotation;
};

const typeText = (module: Module, annotation: Node | undefined) => {
  const values = namedValues(module, withoutUndefined(annotation));

  if (values.length > 0) {
    return values.map((value) => `"${value}"`).join(" | ");
  }

  const text =
    annotation === undefined
      ? ""
      : module.source
          .slice(annotation.start, annotation.end)
          .replaceAll(/\s+/gu, " ")
          .replace(/^\| /u, "")
          .replace(/ \| undefined$/u, "");

  // A handler needs its parentheses only beside the `| undefined` that was removed.
  return text.startsWith("((") && text.endsWith(")") && !text.includes(" | (")
    ? text.slice(1, -1)
    : text;
};

const memberProps = (module: Module, members: readonly Node[]): Props => {
  const own = new Map<string, Prop>();

  for (const member of members) {
    const name = nameOf(nodeAt(member, "key"));

    if (member.type === "TSPropertySignature" && name !== "") {
      const doc = module.docBefore(member.start);
      const [description = "", defaultValue = ""] = doc.split("@default ");

      own.set(name, {
        defaultValue: defaultValue.trim().replace(/\.$/u, ""),
        description: description.trim(),
        required: !hasField(member, "optional", true),
        type: typeText(
          module,
          nodeAt(nodeAt(member, typeAnnotation), typeAnnotation)
        ),
        name,
      });
    }
  }

  return { base: new Set(), own };
};

/** The props behind a type. Its functions call each other, as types refer to types. */
const propsReader = {
  /** The props a type expression stands for. */
  in: (module: Module, node: Node | undefined): Props => {
    if (node?.type === "TSTypeReference") {
      return propsReader.reference(
        module,
        nameOf(nodeAt(node, "typeName")),
        typeArguments(node)
      );
    }

    if (node?.type === "TSParenthesizedType") {
      return propsReader.in(module, nodeAt(node, typeAnnotation));
    }

    if (node?.type === "TSTypeLiteral") {
      return memberProps(module, nodesAt(node, "members"));
    }

    // Unions and intersections. Anything else has no props to list.
    return merge(
      nodesAt(node, "types").map((part) => propsReader.in(module, part))
    );
  },

  /** The props of a type by its name in a module. */
  named: (module: Module, name: string): Props => {
    const declaration = module.declarations.get(name);

    if (declaration?.type === "TSTypeAliasDeclaration") {
      return propsReader.in(module, nodeAt(declaration, typeAnnotation));
    }

    if (declaration?.type === "TSInterfaceDeclaration") {
      return merge([
        ...nodesAt(declaration, "extends").map((heritage) =>
          propsReader.reference(
            module,
            nameOf(nodeAt(heritage, "expression")),
            typeArguments(heritage)
          )
        ),
        memberProps(module, nodesAt(nodeAt(declaration, "body"), "body")),
      ]);
    }

    const source = follow(module, name);

    if (source !== undefined) {
      return propsReader.named(source.module, source.name);
    }

    const imported = module.imports.get(name);

    return imported?.specifier === "react-native"
      ? only(imported.name.replace(/Props$/u, ""))
      : nothing();
  },

  /** The props of a type with its arguments, such as `Omit<ButtonProps, "size">`. */
  reference: (
    module: Module,
    name: string,
    [first, second]: readonly Node[]
  ): Props => {
    const element = partElements.get(name);

    if (element !== undefined) {
      return only(element);
    }

    if (name === "Styled") {
      return propsReader.in(module, first);
    }

    if (name === "Omit" || name === "Pick") {
      const { base, own } = propsReader.in(module, first);
      const keys = new Set(literalKeys(second));
      const picks = name === "Pick";

      return {
        base: picks ? new Set() : base,
        own: new Map([...own].filter(([key]) => keys.has(key) === picks)),
      };
    }

    return propsReader.named(module, name);
  },
};

/** The props of a component, from the type of its first parameter. */
const parameterProps = (module: Module, component: Node) => {
  const [parameter] = nodesAt(component, "params");

  return propsReader.in(
    module,
    nodeAt(nodeAt(parameter, typeAnnotation), typeAnnotation)
  );
};

/** What a component's value says about it. Its functions call each other, as values refer to values. */
const partReader = {
  /** A component by its name in a module. */
  named: (module: Module, name: string): Part | undefined => {
    const value = nodeAt(module.declarations.get(name), "init");

    if (value !== undefined) {
      return partReader.value(module, value, module.docs.get(name) ?? "");
    }

    const source = follow(module, name);

    return source && partReader.named(source.module, source.name);
  },

  /** The parts of a namespace such as `const Dialog = { Popup, Root }`, by name. */
  namespace: (
    module: Module,
    variable: string,
    namespace = variable
  ): Map<string, Part> => {
    const declaration = module.declarations.get(variable);

    if (declaration === undefined) {
      const source = follow(module, variable);

      return source === undefined
        ? new Map<string, Part>()
        : partReader.namespace(source.module, source.name, namespace);
    }

    const value = nodeAt(declaration, "init");

    // `const Menu = menuParts`, whose types are named after `Menu`.
    if (value?.type === "Identifier") {
      const source = follow(module, nameOf(value));

      return source === undefined
        ? new Map<string, Part>()
        : partReader.namespace(source.module, source.name, namespace);
    }

    // A factory's parts show only in the types exported beside it.
    if (value?.type === "CallExpression") {
      return factoryParts(module, namespace);
    }

    return new Map(
      nodesAt(value, "properties").flatMap((property) =>
        partReader.property(module, property, namespace)
      )
    );
  },

  property: (
    module: Module,
    property: Node,
    namespace: string
  ): [name: string, part: Part][] => {
    if (property.type === "SpreadElement") {
      const source = follow(module, nameOf(nodeAt(property, "argument")));

      return source === undefined
        ? []
        : [...partReader.namespace(source.module, source.name)].map(
            ([name, part]) => [
              name,
              {
                ...part,
                props: typedProps(module, namespace, name) ?? part.props,
              },
            ]
          );
    }

    const name = nameOf(nodeAt(property, "key"));
    const value = nodeAt(property, "value");
    const local = nameOf(value);

    const part =
      value?.type === "CallExpression"
        ? partReader.value(module, value, "")
        : partReader.named(module, local);

    return [
      [
        name,
        {
          description: part?.description ?? module.docs.get(local) ?? "",
          props:
            typedProps(module, namespace, name) ?? part?.props ?? nothing(),
        },
      ],
    ];
  },

  /** A component by its value: a function, another component, or a part of a primitive. */
  value: (
    module: Module,
    value: Node,
    description: string
  ): Part | undefined => {
    if (value.type === "MemberExpression" || value.type === "Identifier") {
      const source = follow(module, nameOf(nodeAt(value, "object")));

      const found =
        source === undefined
          ? partReader.named(module, nameOf(value))
          : partReader
              .namespace(source.module, source.name)
              .get(nameOf(nodeAt(value, "property")));

      return (
        found && { ...found, description: description || found.description }
      );
    }

    // `const Row = createSection("row")`: the component is what the function returns.
    const factory = module.declarations.get(nameOf(nodeAt(value, "callee")));

    const component =
      value.type === "CallExpression"
        ? nodeAt(nodeAt(factory, "init"), "body")
        : value;

    return component?.type === "ArrowFunctionExpression"
      ? { description, props: parameterProps(module, component) }
      : undefined;
  },
};

/** The props of a part from the type named after it, wherever the part itself comes from. */
const typedProps = (module: Module, namespace: string, part: string) => {
  const exported = `${namespace}${part}Props`;
  const name = module.exportedTypes.get(exported) ?? exported;

  return module.declarations.has(name) || module.imports.has(name)
    ? propsReader.named(module, name)
    : undefined;
};

const factoryParts = (module: Module, namespace: string) => {
  const parts = new Map<string, Part>();

  for (const [exported, local] of module.exportedTypes) {
    if (exported.startsWith(namespace) && exported.endsWith("Props")) {
      const name = exported.slice(namespace.length, -"Props".length);

      parts.set(name, {
        // The factory may be in the module the part's type comes from.
        description:
          module.docs.get(name) ??
          follow(module, local)?.module.docs.get(name) ??
          "",
        props: propsReader.named(module, local),
      });
    }
  }

  return parts;
};

const cell = (text: string) => text.replaceAll("|", String.raw`\|`);

const codeCell = (text: string) => (text === "" ? "" : `\`${cell(text)}\``);

const propRow = ({ defaultValue, description, name, required, type }: Prop) =>
  `| ${codeCell(name)}${required ? " (required)" : ""} | ${codeCell(type)} | ${codeCell(defaultValue)} | ${cell(description)} |`;

const section = (heading: string, { description, props }: Part) => {
  const base = [...props.base].map((name) => `\`${name}\``).join(" and ");
  const text = [`### ${heading}`, description];

  if (props.own.size > 0) {
    const rows = [...props.own.values()]
      .toSorted((left, right) => left.name.localeCompare(right.name, "en"))
      .map(propRow);

    text.push(
      [
        "| Prop | Type | Default | Description |",
        "| --- | --- | --- | --- |",
        ...rows,
      ].join("\n")
    );
  }

  if (base !== "") {
    text.push(
      `${props.own.size > 0 ? "Also takes" : "Takes"} the props of React Native’s ${base}.`
    );
  }

  return text.filter(Boolean).join("\n\n");
};

const isComponent = (name: string) =>
  /^[A-Z]+[a-z]/u.test(name) && !name.endsWith("Context");

/** Every component a module exports, with the parts of its namespaces. */
const moduleApi = (file: string) => {
  const module = readModule(file);

  return module.exported
    .flatMap((entry) => {
      if (!isComponent(entry)) {
        return [];
      }

      const parts = partReader.namespace(module, entry);

      if (parts.size > 0) {
        return [...parts].map(([part, value]) =>
          section(`${entry}.${part}`, value)
        );
      }

      const found = partReader.named(module, entry);

      return found === undefined ? [] : [section(entry, found)];
    })
    .join("\n\n");
};

/** The API section of a styled component's page. */
export const componentApi = (name: string) =>
  moduleApi(path.join(components, "components", `${name}.tsx`));

/** The API section of a primitive's page. */
export const primitiveApi = (name: string) =>
  moduleApi(path.join(primitives, name, "index.tsx"));
