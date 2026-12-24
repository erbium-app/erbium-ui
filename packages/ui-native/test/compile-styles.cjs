const { mkdir, writeFile } = require("node:fs/promises");
const path = require("node:path");

const { compileStyles } = require("../scripts/uniwind-compiler.cjs");

const root = path.dirname(__dirname);
const cache = path.join(root, "node_modules/.cache/erbium");

/** Compiles the stylesheet once per run; `setup.cjs` hands it to Uniwind in every test file. */
module.exports = async () => {
  await mkdir(cache, { recursive: true });

  const styles = await compileStyles({
    entry: "src/styles/globals.css",
    platform: "ios",
    root,
    types: path.join(cache, "uniwind.d.ts"),
  });

  await writeFile(
    path.join(cache, "styles.cjs"),
    `module.exports = ${styles};\n`
  );
};
