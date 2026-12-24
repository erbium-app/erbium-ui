/*
 * Runs Uniwind's own Metro transform on a stylesheet and hands back the style table it would ship,
 * without Metro. The transform requires Metro's worker for the last step, turning that table into a
 * module; a stand-in takes the source at that point.
 */
const Module = require("node:module");
const path = require("node:path");

const load = Module._load;

/**
 * @param {string} request - The module being required.
 * @param {...unknown} rest - What Node passes along.
 */
Module._load = function loadWithoutMetro(request, ...rest) {
  if (request === "metro-transform-worker") {
    return {
      transform: (_config, _root, _file, data) => ({
        output: [{ data: { code: data.toString("utf-8") } }],
      }),
    };
  }

  return load.call(this, request, ...rest);
};

const { transform } = require(
  path.join(path.dirname(require.resolve("uniwind/metro")), "transformer.cjs")
);

/**
 * @param {object} options - What to compile.
 * @param {string} options.root - The project root.
 * @param {string} options.entry - The stylesheet, relative to the root.
 * @param {"ios" | "android"} options.platform - The platform.
 * @param {string} options.types - Where Uniwind writes its types.
 * @returns {Promise<string>} The body of `rt => ({ scopedVars, vars, stylesheet })`.
 */
exports.compileStyles = async ({ entry, platform, root, types }) => {
  const previous = process.cwd();
  // Uniwind resolves the stylesheet from the working directory, as Metro runs in the project.
  process.chdir(root);

  try {
    const result = await transform(
      {
        uniwind: { cssEntryFile: entry, dtsFile: types, isExpoProject: false },
      },
      root,
      entry,
      Buffer.from(""),
      { dev: false, platform, type: "module" }
    );

    const { code } = result.output[0].data;
    const start = code.indexOf("rt => ");
    const end = code.lastIndexOf(", ['light'");

    if (start === -1 || end === -1) {
      throw new Error("Uniwind changed the module it generates.");
    }

    return code.slice(start, end);
  } finally {
    process.chdir(previous);
  }
};
