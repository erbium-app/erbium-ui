# Registry

- Edit sources only. Regenerate with `vp run registry` and verify with `vp run registry:check`.
- The pre-commit hook rebuilds and stages registry output unless registry sources have unstaged changes; then rebuild manually and commit the output with the sources.
- Commit unrelated generated changes separately first.

# Releases

- The changelog, sidebar version, and "recently updated" dots come from Git. Write `feat`, `fix`, and `perf` subjects for library users, mark breaking changes with `!`, and name the component, since only the newest features naming a page get a dot.
- A breaking change (`!`) needs upgrade notes in the same commit, in `packages/content/changelog/<version>.md`, and in `packages/content/changelog/native/<version>.md` when it changes React Native. Without them the docs build fails and nothing deploys.
- The changelog lists a package change under the first version set in or after its commit, not the version npm got it in. A breaking commit made after a version was raised, even before it was published, therefore moves to the next version and needs notes there too. So when you raise a version, commit and run `vp run release:notes`, write each file it names, and amend. If the change was already in the last published version, the notes say that nothing needs to change from it and point to that version's notes.
- Every published package an item imports needs a version in the registry: list it in `publishedWorkspacePackages`. An icon added to `packages/icons` raises that package's version in the same commit.
- Pushes to `main` deploy, and the deploy stops when a published package (`react`, `react-native`, `cli`, `fonts` or `icons`; the list is `publishedPackages` in `apps/docs/commits.ts`) has a `feat`, `fix` or `perf` commit that npm does not have. Check every package a commit touches, not only the one it is about: one native commit changed `cli`, `fonts` and `icons` without raising them.
- The first such commit after a publish raises that package's `version` in the same commit: a patch for fixes, and for additions to `icons` and `fonts`; a minor for other features and breaking changes. Later commits keep the raised version until it is published. Then run `vp run registry` and `vp run native:registry`, which write the new ranges.
- Before saying work is ready to push, commit it and run `vp run release:check`, which also looks for missing notes. "Raise the version" means a bump is missing. "Is not on npm" means the bump is there, and the user has to run `vp run release` before pushing. Never publish or push unless asked.
