# Registry

- Regenerate with `vp run registry` and verify with `vp run registry:check`. Edit the sources only.
- The pre-commit hook rebuilds and stages registry output unless registry sources have unstaged changes. In that case, rebuild manually and commit the output with the source changes.
- Commit unrelated generated changes separately first.
