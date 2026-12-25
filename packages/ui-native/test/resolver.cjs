/*
 * Resolves as Metro does in an app with Uniwind:
 *   - `react-native` gives the app's Uniwind components, except inside React Native and Uniwind;
 *   - `#` aliases of a workspace package try each of their paths, `.ts` and `.tsx` included.
 *   - packages that ship only ES modules resolve as an import; Babel turns them into CommonJS.
 */
const { existsSync, readFileSync } = require("node:fs");
const path = require("node:path");

const resolveWorklets = require("react-native-worklets/jest/resolver.js");

const keepsReactNative =
  /[\\/]node_modules[\\/](?:uniwind|react-native|@react-native)[\\/]/u;

const isModuleOnly = /^(?:@tanstack\/markdown|remend)(?:\/|$)/u;

const packageOf = (folder) => {
  let current = folder;

  while (!existsSync(path.join(current, "package.json"))) {
    current = path.dirname(current);
  }

  return current;
};

const resolveAlias = (request, basedir) => {
  const root = packageOf(basedir);

  const { imports = {} } = JSON.parse(
    readFileSync(path.join(root, "package.json"), "utf-8")
  );

  for (const [pattern, targets] of Object.entries(imports)) {
    const [before, after] = pattern.split("*");

    if (
      after === undefined ? request !== pattern : !request.startsWith(before)
    ) {
      continue;
    }

    for (const target of [targets].flat()) {
      const file = path.join(
        root,
        target.replace("*", request.slice(before.length))
      );

      if (path.extname(file) !== "" && existsSync(file)) {
        return file;
      }
    }
  }

  return;
};

module.exports = (request, options) => {
  if (request.startsWith("#")) {
    const file = resolveAlias(request, options.basedir);

    if (file !== undefined) {
      return file;
    }
  }

  if (
    request === "react-native" &&
    !keepsReactNative.test(`${options.basedir}/`)
  ) {
    return resolveWorklets("uniwind/components", {
      ...options,
      basedir: __dirname,
    });
  }

  if (isModuleOnly.test(request)) {
    return resolveWorklets(request, {
      ...options,
      conditions: [...options.conditions, "import"],
    });
  }

  return resolveWorklets(request, options);
};
