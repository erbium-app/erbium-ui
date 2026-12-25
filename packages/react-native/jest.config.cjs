/*
 * The rest of the repository tests with `vp test`. React Native ships its source with Flow types
 * and supports mocks of its native side through its Jest preset only, so this package uses Jest.
 */
module.exports = {
  moduleNameMapper: {
    "^#entries\\.json$": "<rootDir>/entries.json",
    "^#package\\.json$": "<rootDir>/package.json",
    "^#test/(.*)$": "<rootDir>/test/$1",
    // An alias of this package, or one inside the shared logic it imports.
    "^#(.*)$": ["<rootDir>/src/$1", "<rootDir>/../core/src/$1"],
  },
  preset: "@react-native/jest-preset",
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
  testMatch: ["<rootDir>/{src,test}/**/*.test.{ts,tsx}"],
  // Bun keeps packages in `node_modules/.bun/<name>@<version>/node_modules/<name>`.
  watchman: false,
  transformIgnorePatterns: [
    "node_modules/(?!(\\.bun/)|((jest-)?react-native|@react-native(-community)?)/)",
  ],
};
