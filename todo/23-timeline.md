# 23 — Timeline and activity feed

Reviewed 2026-12-10.

Scope: rows placed on a time axis, such as roadmaps and subscription histories, and lists of dated events. Not planned yet. An unmerged first pass is kept on [`feat/timeline`](https://github.com/erbium-app/erbium-ui/tree/feat/timeline) (commit `ed942734`), and nothing on `main` depends on it.

## What `main` has

- **[Steps](../packages/content/components/steps/index.md)**: a sequence known up front, with an optional `complete`, `current` or `upcoming` status. Display only.
- **[Stepper](../packages/content/components/stepper/index.md)**: steps the user moves through, checked before the next.
- **[Step Indicator](../packages/content/components/step-indicator/index.md)**: a position only, as dots.
- **[Trace](../packages/content/components/trace/index.md)**: an agent's work as it happens, with rows that expand.
- **[Relative time](../packages/content/react/relative-time.md)**: a live "2h ago" for an event's date.

None of them place anything by time.

## What the branch has

- **Timeline primitive**, `@erbium-ui/react/timeline`: range and scale, scrolling to a time, spans, marks, calendar and duration ticks, and a pointer cursor. The math is in `core.ts`, with core, interaction and server-render tests.
- **Styled Timeline**: a pinned axis and row names, three row sizes, span variants and tones, progress, milestones and captions. Examples cover a roadmap, milestones, subscriptions and an agent trace.
- **Activity Feed**: a list of events as a plain log or joined by a rail, with tones, times, whole-row links, and runs of minor events folded behind one row.

It leaves out dragging and resizing bars, dependency lines, pinch zoom and row virtualization.

## Comparison

| Need | `main` | `feat/timeline` | Keep from the branch |
| --- | --- | --- | --- |
| Process or order progress | Steps | Activity Feed, `rail` | No |
| Agent run as a list | Trace | Activity Feed, nested | No |
| Agent run by duration | None | Timeline, fitted to the width | Yes |
| Roadmap, milestones | None | Timeline | Yes |
| Subscription or billing history | None | Timeline | Yes |
| Log of dated events | Partly: Trace rows, without tones or a time column | Activity Feed, `plain` | Decide |
| Folding minor events | None | `foldTimelineItems` and the fold parts | Decide |

## Open

- [ ] **Wait for a real use.** Start when an app needs a roadmap, a billing history or an event log.
- [ ] **Review the API first.** The branch's API is a first pass. Agree on the parts before porting them, and check whether `TimelineMilestone`, `TimelineDiamond`, `TimelineLine` and `TimelinePin` can be fewer.
- [ ] **Port, do not merge.** The branch is one commit from before Steps existed, and it conflicts with `main` in the registry, manifest and package entries. Copy the source, then regenerate the registry.
- [ ] **Timeline.** Bring over the primitive with its tests, then the styled component.
- [ ] **Activity Feed.** Drop the `rail` variant and `status`, which Steps covers. Decide whether the log is its own component or an example built from existing ones. `foldTimelineItems` does no time math, so it belongs with the log.
- [ ] **Time zones.** Ticks use the local zone, so a server in another zone renders them differently. Decide whether to accept a `timeZone`.
- [ ] **Delete the branch** once the parts worth keeping are on `main`.

## Later

- [ ] **Gantt chart.** Dragging, resizing and dependency lines on top of the Timeline primitive. `getTimeAt(clientX)` already turns a pointer position into a time.
