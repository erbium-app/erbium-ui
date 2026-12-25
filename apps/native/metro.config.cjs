const path = require("node:path");

const { withErbiumIcons } = require("@erbium-ui/icons/metro");
const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

const packages = path.resolve(__dirname, "../../packages");

/** The workspace packages this app bundles from source. */
const sources = ["core", "react-native", "ui-native"].map((name) =>
  path.join(packages, name, "src")
);

/*
 * Metro resolves the `#` aliases in a package.json, but adds no file extension to them. Their
 * published builds have no aliases, so only this app needs the rule.
 */
const withSourceAliases = (config) => {
  const { resolveRequest } = config.resolver;

  return {
    ...config,
    resolver: {
      ...config.resolver,
      resolveRequest: (context, name, platform) => {
        const source = sources.find((directory) =>
          context.originModulePath.startsWith(directory)
        );

        const request =
          source !== undefined && name.startsWith("#")
            ? path.join(source, name.slice(1))
            : name;

        return (resolveRequest ?? context.resolveRequest)(
          context,
          request,
          platform
        );
      },
    },
  };
};

module.exports = withUniwindConfig(
  withErbiumIcons(withSourceAliases(getDefaultConfig(__dirname))),
  { cssEntryFile: "./src/global.css", dtsFile: "./src/uniwind.d.ts" }
);
