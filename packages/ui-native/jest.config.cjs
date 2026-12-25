/*
 * Runs the components on React Native's Jest preset with Uniwind's real runtime and the real
 * styles, so a test can ask what a phone would draw.
 */
const preset = require("@react-native/jest-preset/jest-preset.js");

const { "^react-native($|/.*)": reactNativeFolder, ...moduleNameMapper } =
  preset.moduleNameMapper;

module.exports = {
  ...preset,
  globalSetup: "<rootDir>/test/compile-styles.cjs",
  moduleNameMapper: {
    ...moduleNameMapper,
    // The bare name goes to the resolver, which decides between React Native and Uniwind.
    "^react-native(/.*)$": reactNativeFolder,
  },
  resolver: "<rootDir>/test/resolver.cjs",
  setupFiles: [...preset.setupFiles, "<rootDir>/test/setup.cjs"],
  setupFilesAfterEnv: ["<rootDir>/test/setup-tests.ts"],
  testMatch: ["<rootDir>/{src,test}/**/*.test.{ts,tsx}"],
  // Bun keeps packages in `node_modules/.bun/<name>@<version>/node_modules/<name>`.
  transformIgnorePatterns: [
    "node_modules/(?!(\\.bun/)|((jest-)?react-native[^/]*|@react-native|uniwind|@tanstack/markdown|remend)/)",
  ],
  // The first example compiles every component, which takes a cold cache past the default.
  testTimeout: 60_000,
  watchman: false,
};
