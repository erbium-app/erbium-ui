# Matrix loader: redesign as a surface-independent block

Handoff brief, 2026-12-17.

## The task

The user's words: "the approach that we have taken is wrong in that we have tied the matrix loader to the trace and db states. they should be separate while the api should be expressive enough to allow the developer to choose what they want." And: "redesign the matrix loader as a block element that could play well irrespective of the surface it was used in".

Agree the parts and API with the user before writing code.

## What is wrong today

All of it is uncommitted on `main`.

- `packages/ui/src/components/matrix.tsx` (with `styles/matrix.css`) takes `status` (TanStack AI tool and chat states), `activity` (kinds of agent work) and `sync` (TanStack DB states). The component owns the vocabulary of three domains, the mapping to motion and the colors.
- `blocks/trace.tsx`, `blocks/streaming-response.tsx`, the Trace showcase variants and `apps/website/src/components/transcript.tsx` are wired to those props.
- The docs under `packages/content/components/matrix/` and the showcase under `packages/showcase/src/matrix/` describe the state-based API.

## A starting idea, not approved

The loader names motions and tones by how they look, and knows nothing about agents or sync. Apps, or recipes in the docs, map their own states to a motion. Developers should be able to pick any motion with any color, and ideally define their own. Test this against the user's words and against server rendering, reduced motion and the registry before proposing it.

## What the user has asked for and said

Keep these unless the user changes them.

- No React re-renders for animation. Use SVG, CSS and native browser features.
- Round dots, evenly spaced, with a glow like lumidot's. HTML dots snapped to pixels, looked square and spaced unevenly, so they are SVG circles now.
- Every motion moves every dot. Animating only a few is an anti-pattern.
- No tick or cross shapes. The user liked the ring bloom (done) and checkerboard stutter (failed).
- "Call started" grows like a water bubble from the center to the edges (accepted).
- "Needs approval" is two knocks rippling from the center over pause bars, warning color. The user said it was good. Do not change it.
- Waiting for the model was changed last to a whole-grid wave. Not yet reviewed.
- A wide, expressive set: coding agent work, agent application steps, sync states.
- In a Trace, no normal UI icons. The loader leaves when work finishes and the title slides over with `lib/animate-layout`.
- Color tokens we already have.

## Motions come from the examples

The user's words: "the activities should be changed into the kind of animation that the examples provide and not hand written by you again! those are well designed states that should be thought out and I want you to only take inspiration and apply".

Done by the earlier session on 2026-12-17: `activity` and `sync` motions now each follow a named example motion (below). Keep them unless the user says otherwise, and do not invent new ones.

| Ours | Follows (Chat/matrix title) |
| --- | --- |
| read, search, edit, command | CRT Glide, Radar Arc, Prism Sweep, Flux Columns |
| web, subagent, plan, compact | Twin Orbit, own split and rejoin, Strobe Stack, the original squeeze |
| image, connect | Plasma Veil, Infinity Run |
| idle, ready, queued, offline | Hollow Shell, elevenlabs `pulse`, Block Drop, Lunar Breathe |
| loading, receiving, persisting | elevenlabs `loader`, Shelf Descent, Updraft |
| retrying, reloading, rolled-back | Wing Metronome, Nova Wheel, Right Surge |

Only the ideas were taken from Chat/matrix; the CSS is our own. `error` keeps the stutter.

## Research

- Audited: elevenlabs-ui matrix (`Codes/Packages/elevenlabs-ui`, MIT), lumidot (`Codes/Packages/lumidot`, MIT), `Codes/Chat/matrix` (forbids redistribution in a component library), muload.dev (paid and closed), elavie (`Codes/Fullstack/elavie`, the user wants a start from zero). Do not port code or patterns from the last two licensed ones.
- Elavie's sync badge: `packages/ui/web/src/blocks/sync-status-badge.tsx`.
- TanStack DB: `Codes/Fullstack/db`. Problems after the first load are in `collection.health`, not `status`. Sync uses Electric SQL.
- t3code: `Codes/Chat/t3code/packages/contracts/src/providerRuntime.ts`.
- Safari does not composite animations on SVG children by default.

## Where to check

- Nothing has been looked at in a browser. The user reviews visuals; do not start servers.
- `packages/ui`: 162 tests pass. `apps/website`: 39 pass. Type check clean. Run `vp test` from inside each package.
- `vp check --fix` reflows lines, so re-read before editing by script. Registry output is generated: `vp run registry`.
- Full earlier conversation: `~/.claude/projects/-Volumes-AlirezaDev-Codes-Playground-erbium-ui/b748644b-6184-4fbe-b520-8c485044fc08.jsonl`
