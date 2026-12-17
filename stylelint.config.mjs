import config from "ultracite/stylelint";

// The shape Ultracite's own CLI generates: carry the preset's config
// (including its ignoreFiles globs) at the project level so they resolve
// against this repo's files rather than node_modules. Repo-specific build
// outputs live in .stylelintignore.
export default {
  ...config,
  // In place of the preset's, which cover only Sass and Less; this repo has neither.
  overrides: [
    {
      files: ["**/*.css"],
      rules: {
        // Tailwind's `@utility` is a style rule, so a media query inside one may hold
        // declarations.
        "no-invalid-position-declaration": [
          true,
          { ignoreAtRules: ["utility"] },
        ],
      },
    },
  ],
};
