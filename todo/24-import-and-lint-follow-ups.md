# 24 — Import and lint follow-ups

Left over from the move to import aliases and the documented hooks. Reviewed 2026-12-11.

## Oxlint crash on `declare` blocks

Oxlint 1.97.0 throws `Cannot read properties of undefined (reading 'start')` when a JS plugin calls `getNodeByRangeIndex()` inside a `declare module`, `declare global`, or `namespace` block. Here `anti-slop/require-readable-spacing` makes that call, so `vp check` and the pre-commit hook fail on the file. The bug is in Oxlint, not in anti-slop or Ultracite.

- Issue: [oxc#30960](https://github.com/oxc-project/oxc/issues/30960), a regression from 1.96.0.
- Fix: [oxc#30961](https://github.com/oxc-project/oxc/pull/30961), open on 2026-12-11. The same change, applied to a copy of 1.97.0, stops the crash.

The rule is off for `app-shell.tsx` and `skeleton.tsx` in `oxlint.config.ts`. These files still crash, and block a commit that touches them:

- `apps/docs/src/virtual.d.ts`
- `apps/storybook/src/vite-env.d.ts`
- `apps/website/src/chat/persistence.server.ts`
- `apps/website/src/chat/runs.server.ts`
- `apps/website/src/chat/store.server.ts`

- [ ] Once a release has the fix, update `vite-plus`, which pins the exact Oxlint version.
- [ ] Remove the `anti-slop/require-readable-spacing` override from `oxlint.config.ts`.
- [ ] Run `vp check --no-fmt` and confirm no file reports `Error running JS plugin`.

## Hash links through `href`

`<Button href="#usage">` renders `/#usage`, so it opens the home page. `Link` gives a bare `href` to TanStack Router, which resolves it as a route. `to="." hash="usage"` works, and so does `reloadDocument`.

- [ ] Decide whether `TargetLink` should render a `#` `href` as a native link. Otherwise, document `to="." hash="…"` on the Button and Link pages.

## React version of `@erbium-ui/react`

The package calls `useEffectEvent`, which React added in 19.2, but its peer range is `>=19`. On 19.0 or 19.1 the components that use it fail.

- [ ] Raise the peer range to `>=19.2` and the package version with it. Also listed in [19](./19-erbium-ui-react.md).
