# Registry

- Edit sources only. Regenerate with `vp run registry` and verify with `vp run registry:check`.
- The pre-commit hook rebuilds and stages registry output unless registry sources have unstaged changes; then rebuild manually and commit the output with the sources.
- Commit unrelated generated changes separately first.

# Releases

- The changelog, sidebar version, and "recently updated" dots come from Git. Write `feat`, `fix`, and `perf` subjects for library users, mark breaking changes with `!`, and name the component, since only the newest features naming a page get a dot.
- A breaking change needs upgrade notes in `packages/content/changelog/<version>.md`.
- Every published package an item imports needs a version in the registry: list it in `publishedWorkspacePackages`. An icon added to `packages/icons` raises that package's version in the same commit.
- The first user-facing change to `packages/react`, `packages/cli` or `packages/icons` after a publish raises its version. Pushes to `main` deploy, so run `vp run release` first. `vp run release:check` reports what npm is missing.
