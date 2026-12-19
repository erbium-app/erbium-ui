# Formal verification with TLA-ts

Audit notes from a model-checking pass on 2026-12-19. Its confirmed defects are fixed, each with a regression test (see `git log --grep` for the component). What is left are observations that may or may not be defects, each needing a decision, and areas not audited yet.

## Setup

- `tla@0.0.22` is a workspace dev dependency, added with `vp add -D -w tla`.
- The `tla` skill is vendored in `.agents/skills/tla`, with a symlink at `.claude/skills/tla`. It was installed with `bunx skills add aidenybai/tla-ts --skill tla -y`. `npx skills` fails here because `devEngines` requires bun. Snyk rates the skill medium risk, and its `SKILL.md` has only modeling instructions. Never run `--fix` on it.
- Run a model with `vp exec tla <file>.tla.ts -noTE`. `-noTE` stops it from writing `Program_TTrace_*` files. Docs: <https://tla-ts.com/llms.txt>.
- tla-ts checks plain top-level `let` state and exported synchronous functions directly. It does not call `async` exports, closures or browser APIs. Those need a hand-written `[name].tla.ts` model with one action per segment between `await`s.
- The models used for this audit lived in the session scratchpad and are not committed.

## Open observations

### `cancel` frees the upload slot before the request ends

`cancel` marks the upload `canceled` and calls `pump()` straight away, so the next queued upload starts while the aborted request may still be in flight on the network. The number of real requests can briefly exceed `concurrency`. This matches the docs ("Stops a queued or running upload"), so it is probably intended. If the limit is meant to bound real requests, `cancel` would have to wait for the handler to settle.

### Smaller observations (not defects, or only cosmetic)

- `dropzone/core.ts`, `isFileAccepted`: `accept="*/*"` matches no file, because `*/*` goes through the `/*` branch and compares the group `*` to the file's group. An input's `accept` does not define `*/*`, so this may be intended. Say so in the docs, or treat it as accept-all.
- `truncate/core.ts`, `splitMiddle`: `defaultEnd` drops two UTF-16 units with `extension.slice(2)`. When the name's last character is an emoji or other astral character, the end keeps one character too many. `quarterly-report-fin😀.pdf` keeps `t-fin😀.pdf`, which is six name characters instead of five. Cosmetic.
- `slider/core.ts`: with `{ min: 0, max: 100, step: 0.3 }`, keyboard movement stops at `99.9`, since `100` is not on the step grid. This matches a native range input. Document it or snap `max` to the grid.
- `composer/core.ts`, `createComposerDelivery().dispose()`: it resets `state` and `pending` without notifying subscribers. The only caller is an unmount cleanup in `parts.tsx`, so it is harmless today. It would leave a subscriber showing `submitting` if anyone called it on a mounted draft.
- `composer/core.ts`: an `uncertain` submission stays locked until a `reconcile` arrives. The code comment says this is intended. There is no timeout and no way out other than `dispose`, so the host has to guarantee a receipt.
- `carousel/core.ts`, `clampCarouselValue(NaN, n)`: returns `NaN`. Callers were not checked.
- `relative-time/core.ts`: the relative text and the duration text can name different units for one date, because the relative text counts calendar days in the zone and the duration counts elapsed time. Examples from a random run: a date 23 hours ahead reads "tomorrow" (unit `day`) while the duration is 23 hours; a date 11 months and 30 days ahead reads "in 1 year". It follows the comment "only days are counted on the calendar", so it looks intended. Say so in the docs if users compare the two.
- `image/core.ts`: `blankImage(NaN, 10)` writes `width='NaN'`. A loader built with `height` (a crop) sends that height to every URL, so each width in `srcset`, and the 32 pixel placeholder, gets a different aspect ratio (`width=32,height=400`). `serializeCloudflareOptions({ background: "rgb(255,0,0)" })` writes the commas of the colour into the comma-separated option list, which Cloudflare may read as separate options. A placeholder `src` that ends in a backslash or holds a newline breaks the `url("…")` and the placeholder is dropped. All cosmetic or by documented design.
- `filters/rules.ts`, `toOptionCounts`: an array cell with a repeated option, such as `["a", "a"]`, counts it twice, so a count can exceed the number of rows.
- `filters/adapters.ts`, `useListFilters`: `filter.id in fields` also matches inherited names such as `constructor`. A rule for such an id would match every item against an undefined cell. `useFilterSearch` filters ids with `Object.hasOwn`, so the URL path is safe, but a caller who passes `value` directly is not. Use `Object.hasOwn`.
- `filters/adapters.ts`, `useFilterSearch`: the `pending` ref is cleared only when `value` changes. If a navigation is refused or normalized away, so that `search` keeps the same identity, the next change is built on top of the unapplied one. Read only, not reproduced.
- `dropzone/router.ts`: `#internal` is set on `dragstart` and cleared on `dragend` or `drop`. Browsers can skip `dragend` when the dragged element is removed during the drag. Then every later file drag is ignored (no `preventDefault`), and the browser opens the file in place of the page, until an internal drop happens. Read only, needs a browser to confirm.
- `internal/svg-export.ts`, `findById`: the id goes into `[id="…"]` unescaped, so a `<use href="#a"b">` throws a `SyntaxError`. Use `CSS.escape`. `toDataURL` writes `data:;base64,` for a blob without a type.

## Models that passed

| Area | Source | Properties | Result |
| --- | --- | --- | --- |
| Upload store with 3 files, `retry`, `remove`, `progress`, stale attempts | `upload/core.ts` | `withinConcurrency`, `activeHoldsController`, `noIdleQueue`, `settledHasNoController` | Passed, 12,245 distinct states, depth 14 |
| Carousel navigation, called through the real functions | `carousel/core.ts` | Value stays in `0..count-1` across `next`, `previous`, `first`, `last`, autoplay, loop toggling and resizing | Passed, 12 distinct states |
| Pagination layout, called through the real function | `pagination/core.ts` | Ascending unique pages, current page shown, ends shown, no gap shorter than two pages hidden by an ellipsis, constant item count as the page moves | Passed, 900 distinct states with TLA-ts. A brute force over 25 page counts, 0 to 3 siblings and 0 to 3 boundaries also found no violation |
| Stepper reducer, called through the real `createFlow` and `reduce`, linear navigation | `stepper/core.ts` | Effects consistent (at most one settle and one guard or finish, `to` matches the new current step), current step enabled, resolutions and issues refer to real steps, guard target valid, finished means complete, linear reachability, review needs readiness | Passed, 1,170 distinct states |
| Stepper, free navigation with `leaveInvalid: "block"` | `stepper/core.ts` | Same properties, linear reachability not applied | Passed, 3,090 distinct states |
| Stepper, free navigation with `leaveInvalid: "allow"` | `stepper/core.ts` | Same properties | Passed, 2,999 distinct states |
| Composer delivery machine | `composer/core.ts` | Locked states always have a pending transfer, pending matches the state's operation, `accept()` runs at most once per submit, across stale sends, external reconcile and reject, and `dispose` | Passed, 1,035 distinct states |

Checked by randomized or exhaustive runs of the real code, without TLA-ts:

| Area | Source | What ran | Result |
| --- | --- | --- | --- |
| Attachment manager | `attachment-manager/core.ts` | 4,000 random sequences of `add`, `remove`, `sync`, `release`, `clear`, resolve, reject and progress, with async handlers and concurrency 2. Checks: active count within the limit, no duplicate attachment ids, status matches the upload, `blockers()` equals the non-ready attachments, no detached upload still active or queued, no idle queue | Passed |
| Tag creation | `tag-creation/core.ts` | Every combination of up to four candidates from five strings, with three starting values, `max` of 0 to 3 or unset, and duplicates on and off. Checks: never above `max`, no duplicates, `added` plus `rejected` equals the non-empty candidates, value equals start plus added | Passed |
| Table of contents, selection popover, reference preview | `table-of-contents/core.ts`, `selection-popover/core.ts`, `reference-preview/core.ts` | Read only. `precedes` handles contained and disconnected nodes, and `collectGallery` handles repeats and an unmounted opened reference | No issue found by reading |
| Message scroller math | `message-scroller/core.ts` | Read only: `clampScrollTop`, `distanceFromEnd`, `endScrollTop`, `roomFor`, `alignedScrollTop` | No issue found by reading |
| Filter URL codec | `filters/search.ts` | 200,000 random rules across every type and operator, with option values built from `%`, `,`, `2`, `C`, `5`, `.` and operator names, text with `is.` and `between.` prefixes, and number extremes. Check: `decodeFilterParam(encodeFilterParam(rule))` equals the rule | Passed. The only difference is a text rule with `""`, which decodes to no values, as designed. |
| Cascader tree | `cascader/tree.ts` | Read only: index, duplicate values, level rows, search trail, selected counts | No issue found by reading. Duplicate values keep the first node and skip its children, as documented |
| Editor commands, range mapping, quote, attachments | `editor/core.ts`, `map-range.ts`, `quote.ts`, `attachments.ts` | Read only | No issue found by reading. These depend on Tiptap and ProseMirror state, which needs a browser or a document to run |
| Filter matching, editor bindings, summaries | `filters/rules.ts`, `editor.ts`, `presentation.ts` | Read, plus a date check across time zones | One defect, fixed. Range ends are swapped when reversed, as documented |
| Editable, video player, internal helpers | `editable/index.ts`, `video-player/*`, `internal/resolve.ts`, `change-details.ts`, `random-id.ts` | Read only | No issue found. Editable and the video player only re-export. `createChangeDetails` keeps its `isCanceled` getter |
| Relative time | `relative-time/core.ts` | 30,000 random dates (past and future, from 1 second to 1 year) in 6 time zones (including DST and half-hour offsets) and 4 locales (including `fa-IR` and `ar`), with random `maxUnits`, `numeric`, `threshold`, `nowThreshold` and `format`. Checks: `nextChange` is after now, and the text does not change before `nextChange` (sampled at +1 ms, the middle and `nextChange - 1`). Duration parts stay in range | Passed. The only differences are the relative and duration unit names in the observation above |
| Image props and loaders | `image/core.ts` | Read, plus probes of `cloudflareLoader`, `getImageProps` with crop options, and `blankImage` | One defect, fixed, and the observations above |
| QR code | `qr-code/core.ts` | Scan-back with resvg and jsQR for 4 levels (L, M, Q, H) × logo size 0, 0.15 and 0.3 × 40 random values of 8 to 400 characters | One defect at level `L`, fixed. Every other combination read back |
| Filter adapters and pickers | `filters/adapters.ts`, `pickers.ts` | Read only | No defect. The observations above |
| Editor link form | `editor/link/core.ts` | Probed 13 inputs through `normalizeLinkHref` and the Link extension's `isAllowedUri`, including script schemes | One defect, fixed. Script schemes are refused |
| Editor references | `editor/reference/core.ts` | Probed labels with invisible characters, a cut emoji, JSON with `nodeSize` and a 20,000-level nested document | One defect, fixed. Deep nesting is fine |
| Block menu actions, markdown clipboard | `editor/block-menu/core.ts`, `editor/markdown/clipboard.ts` | Read only | No issue found by reading. They need a ProseMirror document to run |
| Dropzone router | `dropzone/router.ts` | Read only | A disabled zone under the pointer still receives, and rejects with `disabled`, as documented. One browser-dependent observation above |
| SVG export | `internal/svg-export.ts` | Read only | Two cosmetic observations above |

## Bounds and assumptions

- Upload: concurrency 2, 3 to 4 files, up to 2 attempts per file, and one file whose handler throws synchronously. Bytes loaded are not modeled, only the status. `clear`, `previewUrl` and `subscribe` are not modeled.
- A 5-file upload model with all actions ran out of heap (4192 MB). To check larger sizes, use `@symmetric` on the id type or `@view`.
- Carousel: 1 to 3 positions. A `NaN` or fractional `value` is not modeled. `clampCarouselValue(NaN, n)` would return `NaN`, because `Math.trunc`, `Math.max` and `Math.min` all pass `NaN` through. No caller was checked.
- Pagination: pages 1 to 10, page counts 1 to 10, 0 to 2 siblings and 0 to 2 boundaries.
- Stepper: four steps (`a` required, `b` optional and removable, `c` required, `d` a review step), tokens below 6 (a `@constraint`, so a bug that needs more moves is outside the search), three guard outcomes, stale and fresh tokens, issues on `a` or `c`, and toggling `b`. `RESTORE` and `SYNC` events and flows with more steps are not modeled. The first stepper run reported a violation that came from my model, not the code: I flipped the flow before calling `reduce`, so the old and new flows matched. The corrected model passes.
- Composer delivery: two operation ids, up to three submits, and a send that can return a receipt for a different operation. A send that throws is modeled as an `uncertain` receipt. The `accept()` callback and the `signal` are not modeled.
- The tag, attachment and slider checks are bounded fuzz or enumeration runs, not model checking. They show no violation in the cases tried.
- A pass applies only to the explored model and bounds.

## Next candidates

Not audited yet:

- `parts.tsx` of `image`, `qr-code` and `relative-time`, and `clock.ts`. Not read.
- `message-scroller/controller.ts` (1,328 lines), `editor/suggestion`, `editor/block-type/convert.ts`, `tag-creation/use-tag-creation.ts`, `table-of-contents/use-scroll-spy.ts` and `internal/thumbhash.ts`. Not read, or read in part. Most need a DOM or a ProseMirror document.
- `editor/client.ts` and the Tiptap-bound parts, which need a document to run. `editable/parts.tsx` and `cascader/parts.tsx`, which hold the React behavior.
- A deeper upload and attachment model that includes `retry`, `remove` and `sync` with the synchronous-throw handler. Use `@symmetric` on the id type to fit more files in memory.
- A model for the TLA-ts `@view` and `@symmetric` tags on the stepper, to raise the token bound above 6.

Also consider a `vp run` script and CI step for `tla` models once they live in the repo, for example `packages/react/test/*.tla.ts`. A model there would have to import with the `#` aliases, which plain Node reads only through exact keys (see `AGENTS.md`).
