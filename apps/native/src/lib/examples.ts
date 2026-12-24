import type * as React from "react";

interface ExampleModule {
  default: React.ComponentType;
}

/** One example, from `src/examples/<component>/<variant>.tsx`. */
interface Example {
  Component: React.ComponentType;
  /** The file's name, unique within its component. */
  id: string;
  title: string;
}

const titleOf = (slug: string) => {
  const words = slug.replaceAll("-", " ");

  return words.charAt(0).toUpperCase() + words.slice(1);
};

const examplePath = /^\.\/(?<component>[\w-]+)\/(?<variant>[\w-]+)\.tsx$/u;

interface ExampleContext {
  (path: string): ExampleModule;
  keys: () => string[];
}

/* Metro reads the folder when it bundles, so a new file shows up by itself. */
const modules: ExampleContext = require.context("../examples", true, /\.tsx$/u);

const examples = new Map<string, Example[]>();

// oxlint-disable-next-line unicorn/no-array-sort -- Android lacks toSorted, so sort a private copy.
for (const path of [...modules.keys()].sort()) {
  const { component, variant } = examplePath.exec(path)?.groups ?? {};

  if (component !== undefined && variant !== undefined) {
    const example = {
      Component: modules(path).default,
      id: variant,
      title: titleOf(variant),
    };

    examples.set(component, [...(examples.get(component) ?? []), example]);
  }
}

/* What a component looks like comes first, then its looks and sizes, then the rest by name. */
const leading = ["basic", "variants", "sizes"];

const rankOf = ({ id }: Example) => {
  const rank = leading.indexOf(id);

  return rank === -1 ? leading.length : rank;
};

for (const variants of examples.values()) {
  variants.sort((left, right) => rankOf(left) - rankOf(right));
}

const components = [...examples.keys()].map((name) => ({
  name,
  title: titleOf(name),
}));

export { components, examples, titleOf };

export type { Example };
