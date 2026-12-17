# Matrix loader

Rebuilt on 2026-12-17 as a block, `packages/ui/src/blocks/matrix.tsx`, on the `feat/matrix` branch. The docs are in `packages/content/components/matrix/`.

## What was decided

- The loader names motions by how they look and knows nothing about agents, traces or sync. Each app maps its own states to a motion and a color.
- `motion` takes a built-in name or a `MatrixMotion` object. Built-ins use the same format. `playback` is `loop`, `once` or `stopped`, as on Border Beam.
- Color and size are classes, and speed is `--matrix-duration`.

## Keep these

- No React renders for animation: SVG and CSS only.
- Round, evenly spaced SVG dots with a glow. HTML dots snapped to pixels.
- Every motion moves every dot, and none draws a tick or a cross.
- The motions follow the examples the user chose. Don't change or add one without asking. `knock`, `bubble`, `bloom`, `stutter`, `squeeze` and `split` were accepted by name.
- In a Trace, no other icons lead a row. The matrix leaves when the work ends and the title slides over.
- Don't port code from `Codes/Chat/matrix` or muload.dev; their licences forbid it.

## Left

- The website's sidebar shows no agent state yet: its chat list does not say whether a run is live. Add that to the chats API, then lead each chat's row with a `Matrix`, before its label, as in the sidebar example.
- Use it for sync status once TanStack DB is in.
- Safari does not composite animations on SVG children, so check a long list there.
