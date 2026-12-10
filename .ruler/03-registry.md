# Registry

- Regenerate with `vp run registry` and verify with `vp run registry:check`. Edit the sources only.
- The pre-commit hook rebuilds and stages registry output unless registry sources have unstaged changes. In that case, rebuild manually and commit the output with the source changes.
- Commit unrelated generated changes separately first.

# Releases

- The changelog, sidebar version, and "recently updated" dots come from Git. Write `feat`, `fix`, and `perf` subjects for library users, and mark breaking changes with `!`. Name the component in the subject, since only the newest features that name a page get a dot.
- A breaking change needs upgrade notes in `packages/content/changelog/<version>.md`.
- The first user-facing change to `packages/react` or `packages/cli` after a publish raises that package's version. Pushes to `main` deploy, so publish with `vp run release` first. `vp run release:check` reports what npm is missing.
