import type * as React from "react";

interface ExampleModule {
  default: React.ComponentType;
}

/** One example, from `src/examples/<component>/<variant>.tsx`. */
interface Example {
  Component: React.ComponentType;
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
      title: titleOf(variant),
    };

    examples.set(component, [...(examples.get(component) ?? []), example]);
  }
}

const components = [...examples.keys()].map((name) => ({
  name,
  title: titleOf(name),
}));

export { components, examples, titleOf };

export type { Example };
