# Formal verification with TLA-ts

Audit notes from a model-checking pass on 2026-12-19. The numbered defects were fixed in later commits, each named in its heading. Finding 2 and the observations in section 6 are left as they are.

## Setup

- `tla@0.0.22` is a workspace dev dependency, added with `vp add -D -w tla`.
- The `tla` skill is vendored in `.agents/skills/tla`, with a symlink at `.claude/skills/tla`. It was installed with `bunx skills add aidenybai/tla-ts --skill tla -y`. `npx skills` fails here because `devEngines` requires bun. Snyk rates the skill medium risk, and its `SKILL.md` has only modeling instructions. Never run `--fix` on it.
- Run a model with `vp exec tla <file>.tla.ts -noTE`. `-noTE` stops it from writing `Program_TTrace_*` files. Docs: <https://tla-ts.com/llms.txt>.
- tla-ts checks plain top-level `let` state and exported synchronous functions directly. It does not call `async` exports, closures or browser APIs. Those need a hand-written `[name].tla.ts` model with one action per segment between `await`s.
- The models used for this audit lived in the session scratchpad and are not committed. The upload model is reproduced below so the result can be rerun.

## Findings

### 1. `createUploadStore` can exceed `concurrency` (fixed in 691a64ec)

File: `packages/react/src/upload/core.ts`, in `start`, `settle` and `pump`.

Property that fails: at most `concurrency` uploads are `uploading` or `processing` at once.

Steps, with `concurrency: 2`:

1. `store.add([a, b, c, d])` queues all four and calls `pump()` once. `free` is computed as 2.
2. `pump` starts `a`. Its handler throws synchronously, before returning a promise. The `catch` in `send` runs before the first `await`, so `settle` runs inside `start`. `a` becomes `error`, and `settle` calls a nested `pump()`.
3. The nested `pump` sees `free = 2` and starts `b` and `c`.
4. The outer loop continues with its stale `free`, now 1, and starts `d`.
5. `b`, `c` and `d` are `uploading`. That is 3 active with a limit of 2.

Confirmed against a copy of the real `core.ts`: the output was `a:error b:uploading c:uploading d:uploading`, and 3 of 2 active.

Reach: only a non-`async` `UploadHandler` that throws synchronously, such as from argument validation. It also needs a `pump` with more than one free slot, such as a batch add or several slots freeing at once. An `async` handler can't trigger it. The `UploadHandler` type returns a `Promise`, so a synchronous throw is outside the type contract but still reachable from plain JavaScript.

Candidate fix, not applied: recompute `running()` on each `pump` iteration instead of keeping a counter. Alternatively, wrap the handler call so a synchronous throw settles on a microtask. Add a regression test to `packages/react/src/upload/core.test.ts` that uses a handler that throws synchronously and a batch add.

Needs a decision: fix, or document that handlers must not throw synchronously.

### 2. Observation: `cancel` frees the slot before the request ends (not a defect)

`cancel` marks the upload `canceled` and calls `pump()` straight away, so the next queued upload starts while the aborted request may still be in flight on the network. The number of real requests can briefly exceed `concurrency`. This matches the docs ("Stops a queued or running upload"), so it is probably intended. If the limit is meant to bound real requests, `cancel` would have to wait for the handler to settle.

### 3. Log-scale slider with `step` emits unrounded values on key presses (fixed in 7cfc2026)

File: `packages/react/src/slider/core.ts`, in `moveAlongScale`.

Property that fails: every value the slider emits sits on the step grid, and every key press in a direction moves the value that way.

Steps, with `{ min: 1, max: 1000, step: 0.3, scale: "log" }` and ArrowUp pressed repeatedly from 1:

1. Presses give `1.3` and `1.6`, which are rounded onto the grid.
2. The third press rounds to the same value as `1.6`, so the "move at least one step" fallback runs: `next = value + direction * step`. That line skips `roundToStep`.
3. The slider emits `1.9000000000000001`, a float tail that reaches `onValueChange` and `aria-valuenow`.
4. The next press rounds back to `1.9`, which is lower than `1.9000000000000001`, so ArrowUp steps backwards by a rounding error and looks like a no-op.
5. Later values keep the drift, such as `2.1999999999999997`.

Confirmed against the real `moveAlongScale` and `fromTrackPosition`. The linear branch is not affected, because it rounds through `roundToStep`.

Found by fuzzing 45 axis configurations (linear and log, steps 0.1 to 7, uneven `steps`). `valueAtTrackPosition` stayed in range, was monotone in the track position and was idempotent under `snapValue` in all of them.

Candidate fix, not applied: round the fallback with `roundToStep(value + direction * step, lower, step)` before clamping. Add a test with the configuration above that presses ArrowUp five times and expects `1.3, 1.6, 1.9, 2.2, 2.5`.

Needs a decision: fix.

### 4. `isRemoteUrl` misses `https:host` on a page served over `http` (fixed in fb6189a9, security)

File: `packages/react/src/streaming-response/core.ts`.

Property that fails: any URL that makes the browser leave the page's origin counts as remote. A remote image in model output can carry data away, which is why the check exists.

Steps:

1. Open the chat on a page served over `http`, such as `http://localhost:3000/chat` or an intranet host.
2. Model output contains `![x](https:evil.com/x.png)`.
3. `isRemoteUrl("https:evil.com/x.png")` resolves the URL against the fixed base `https://relative.invalid/`. The scheme matches the base, so the parser reads it as relative, and the function returns `false`.
4. The browser resolves the same URL against `http://localhost:3000/chat`. The scheme differs from the base, so it reads `evil.com` as the host and loads the image.

`https:/evil.com/x.png` behaves the same. A page served over `https` is not affected: the browser reads `https:evil.com` as relative there. In that case `http:evil.com` is the one that crosses, and `isRemoteUrl` already returns `true` for it.

Every other probe returned the right answer. I tried 30 inputs, including `//host`, backslash forms, leading whitespace and control characters, `user@host` tricks, `HTTPS://`, `data:`, `blob:` and `javascript:`.

Candidate fix, not applied: also resolve against an `http://` base and report remote when either result leaves the placeholder host, or treat any URL that starts with `http:` or `https:` after parsing as remote. Add tests for both schemes with `https:evil.com`, `https:/evil.com` and `http:evil.com`.

Needs a decision: fix, and say whether dev and intranet `http` hosts are in scope for the guarantee.

### 5. `formatFileSize` rounds up at unit boundaries and prints `NaN byte` (fixed in 028b0bbd, minor)

File: `packages/react/src/dropzone/core.ts`.

Steps:

1. `formatFileSize(999_500, "en")` returns `1,000 kB`. `999_999` does too. The value stays below 1000, so the unit does not move up, and then the formatter rounds to 0 digits, because the value is at least 10.
2. The expected output is `1 MB`.
3. `formatFileSize(Number.NaN)` returns `NaN byte`, and `Infinity` returns `∞ TB`.

`9_950` bytes gives `10 kB`, which is correct, because the unit does not change there.

Candidate fix, not applied: round the value with the same digits the formatter will use, then move up a unit if the rounded value reaches 1000. Guard non-finite input. Add tests for 999_499, 999_500 and `NaN`.

Needs a decision: fix.

### 7. A throwing `onValueChange` wedges the stepper store (fixed in 6298d279)

File: `packages/react/src/stepper/store.ts`, `dispatch`.

Steps, run against the real `createStepperStore` with a 3-step linear flow and no guard:

1. `setCallbacks({ onValueChange })` where the callback throws on its first call.
2. `await store.next()`. With no guard, the move resolves through the queue, so `onValueChange` runs inside the drain loop, where `draining` is `true`. The call rejects with the thrown error. That part is fine.
3. `draining` is never reset, because the loop has no `try/finally`. The state did move to `b`, but no listener was told (`notified` stays 0).
4. `await store.next()` again never settles. Its guard result goes into `queue`, and `dispatch` returns early because `draining` is still set. Every later move hangs, and React never re-renders.

Candidate fix, not applied: reset `draining` in a `finally`, and notify listeners even when a callback throws. Add a test that a throwing `onValueChange` leaves the store usable.

Needs a decision: fix, and whether a throwing callback should reject the action or be reported and swallowed.

### 8. A move started from `onValueChange` leaves the outer `next()` unresolved (fixed in 87661f7e, minor)

File: `packages/react/src/stepper/store.ts`, `dispatch` and `navigate`.

Steps, against the real store, no guard:

1. `setCallbacks({ onValueChange: (v) => { if (v === "b") void store.next(); } })`.
2. `await store.next()` from step `a`. The callback runs for `b` inside the drain and starts a second move.
3. The second move writes its resolver to `waiting`, replacing the first one, so the first promise has no resolver left. The store ends on `c` and the second move resolves, but the first `await` never returns.

The comment above `dispatch` says events never re-enter the reducer. A callback that navigates does. Auto-advancing from `onValueChange` is plausible, for example skipping a step that needs nothing.

Candidate fix, not applied: keep a list of waiting resolvers, or queue navigation events that arrive while `draining` or while effects run, and process them after the current one.

Needs a decision: fix, or document that callbacks must not navigate synchronously.

### 9. The form adapter treats `File`, `Set` and `Map` answers as empty (fixed in 9e82ced7)

File: `packages/react/src/stepper/form.ts`, `isEmptyValue` and `serialize`.

Steps, checked with the same two functions on real `File`, `Set` and `Map` values:

1. `isEmptyValue({ avatar: new File(["hello"], "a.txt") })` is `true`, and so are `{ tags: new Set(["x"]) }` and `{ m: new Map([["a", 1]]) }`. The walk uses `Object.values`, which is `[]` for these, so `every` passes.
2. For an optional step the guard returns `skip` when the group is empty, without validating. A user who attached a file on an optional step has the step skipped as untouched.
3. `serialize` uses `JSON.stringify`, which gives `{"avatar":{}}` for any `File`. Replacing a completed answer's file with a different file does not change the string, so `invalidateOnEdit` never reopens the step. The same holds for `Set` and `Map`.
4. A `bigint` anywhere in a group's value makes `JSON.stringify` throw. The throw happens in the store subscription callback.
5. An object with a null prototype is not `instanceof Object`, so it counts as non-empty even when all its values are empty.

Candidate fix, not applied: treat anything that is not a plain object or array as non-empty (`File`, `Blob`, `Set` with size, `Map` with size), and serialize with a replacer that writes name, size and last-modified for files and entries for `Set` and `Map`, and `String()` for `bigint`.

Needs a decision: fix. The `isEmpty` option already works around step 2 for a single form.

### 10. A date rule matches the same instant differently by cell type (fixed in f11a11ae, minor)

File: `packages/react/src/filters/rules.ts`, `toDayKey` and `parseDayKey`.

Steps, with `TZ=Asia/Tokyo` and the rule `date is 2024-01-02`:

1. The instant `2024-01-02T23:30:00Z` is local January 3 in Tokyo.
2. As a `Date`, it does not match (local day `2024-01-03`). As an epoch number, it does not match. As the ISO string, it matches, because `toDayKey` slices the first 10 characters and keeps the UTC date. With `TZ=UTC` all three match.
3. A table column that mixes `Date` cells and ISO string cells filters them differently in the same view.
4. `dayKey` in `search.ts` checks only the shape, so `?due=2024-13-45` is accepted. `parseDayKey` rolls it over, so the chip shows a different date from the one matched. `parseDayKey("0050-01-01")` gives year 1950, because `new Date(year, ...)` maps years 0–99.

Candidate fix, not applied: for strings with a time part, parse as an instant and format the local day. Decide the rule for date-only strings and write it in the docs. Validate month and day ranges in the codec. Use `setFullYear` in `parseDayKey`.

Needs a decision: which day an ISO timestamp belongs to.

### 11. A number param accepts whitespace, hex and binary (fixed in dbfdda9c, minor)

File: `packages/react/src/filters/search.ts`, `decodeValue`.

`decodeFilterParam("number", …)` uses `Number(token)`, which gives `[0]` for `" "` and tab, `[16]` for `0x10`, `[3]` for `0b11`, `[1000]` for `1e3` and `[5]` for `+5`. Only `1_0` is refused. A link with `?estimate=%20` becomes a rule for `0`, not a dropped param, and `validateFilterSearch` rewrites it as `0`.

Candidate fix, not applied: accept only a decimal pattern before calling `Number`. Add tests for blank and prefixed tokens.

### 12. `cloudflareLoader` treats a protocol-relative `src` as a path on the zone (fixed in df681d67)

File: `packages/react/src/image/core.ts`, `cloudflareLoader`.

Steps, against the real loader with `zone: "https://img.example.com"`:

1. `loader({ src: "//cdn.other.com/a.jpg", width: 640 })` returns `https://img.example.com/cdn-cgi/image/format=auto,width=640/cdn.other.com/a.jpg`.
2. `isAbsolute` tests only for `https://` and `http://`, so `//cdn.other.com/…` goes through `trimLeadingSlashes`, which strips both slashes. Cloudflare then looks for `cdn.other.com/a.jpg` on the zone, and the image fails or the wrong one loads.
3. An `https://` source is kept whole, as intended.

Candidate fix, not applied: treat a source that starts with `//` as absolute and prefix the page's scheme or `https:`. Add a test.

Needs a decision: fix.

### 13. The largest logo is not safe below error correction level `M` (fixed in b5ac3063, minor)

File: `packages/react/src/qr-code/core.ts`, `getCutout` and `QR_CODE_MAX_LOGO_SIZE`.

The doc says 30% of the width is "the widest logo area that error correction still recovers reliably". That holds for the default level (`H` with a logo), `Q` and `M`. The existing scan-back test covers only those levels.

Steps, using the test's own `draw` and `scan` (resvg render and jsQR) over 30 random values per length, with an explicit `level: "L"` and `logoSize: 0.3`:

| Value length | Version | Unreadable   |
| ------------ | ------- | ------------ |
| 8 to 80      | 1 to 5  | 0 of 30 each |
| 160          | 8       | 10 of 30     |
| 400          | 13      | 18 of 30     |

At `M` every length read back. jsQR is a weaker decoder than a phone, so real scanners likely do better, but the area of a 30% cutout (9% of modules, plus the finder-adjacent ones) is more than level `L` recovers by design.

Candidate fix, not applied: cap the cutout by level (for example 0.15 at `L`), or raise the level when a logo is set, as the default already does. Add `L` with a long value to the scan-back test.

Needs a decision: cap, raise, or document.

### 14. The editor link form rejects a host with a port (fixed in 7d785bf5, minor)

File: `packages/react/src/editor/link/core.ts`, `normalizeLinkHref`.

Steps, with the real function and the Link extension's `isAllowedUri`:

1. `normalizeLinkHref("localhost:3000")` and `normalizeLinkHref("example.com:8080/x")` return the text unchanged. `schemePattern` allows dots in a scheme, so `localhost:` and `example.com:` read as schemes.
2. The Link extension then refuses the unknown protocol, and `applyLink` returns `false`. The form gives the user no reason. `192.168.1.5:8080` works, because a scheme cannot start with a digit.
3. An email such as `john@example.com` becomes `https://john@example.com`, a link to `example.com` with `john` as user info, and not a `mailto:` link.
4. Script schemes are safe: `javascript:`, `JaVaScRiPt:`, `data:` and `vbscript:` are all refused by the extension. Tabs inside a scheme make the function return `null`.

Candidate fix, not applied: treat `host:port` (a colon followed by digits and then `/`, `?`, `#` or the end) as a host, and turn a bare email into `mailto:`. Add the cases to the `it.each` table.

Needs a decision: fix.

### 15. Reference labels keep invisible characters, and `readEditorReferences` throws on JSON with `nodeSize` (fixed in fbfaea21)

File: `packages/react/src/editor/reference/core.ts`.

Steps, with the real functions:

1. The `unsafe` pattern removes C0 and C1 controls and the bidi embeddings and isolates (U+202A to 202E, 2066 to 2069). It keeps U+200B (zero width space), U+200E and U+200F (left and right marks), U+061C (Arabic letter mark), U+2028 and U+FEFF.
2. A label of only `\u200B` passes `safeLabel`, so the reference shows as an empty `@`, and `editorReferenceText` returns `@` plus the invisible character. The marks can reorder the `@` and the text around it, which the pattern's comment says it is meant to stop.
3. `slice(0, 120)` can cut a surrogate pair. A 119-character label followed by an emoji ends in a lone `\ud83d`.
4. `isLiveNode` is `"nodeSize" in doc`. Received JSON such as `{ type: "doc", nodeSize: 1, content: [...] }` is taken for a live node, and `readEditorReferences` throws `doc.descendants is not a function`. `restoreEditorReferences` does not use it and is unaffected. The function is documented for stored or received JSON.

Candidate fix, not applied: remove `\p{Cf}`, U+2028 and U+2029 as well, cut the label by code points, and detect a live node with `typeof doc.descendants === "function"`. Add tests for each.

Needs a decision: fix.

### 6. Smaller observations (not defects, or only cosmetic)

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
| Filter URL codec | `filters/search.ts` | 200,000 random rules across every type and operator, with option values built from `%`, `,`, `2`, `C`, `5`, `.` and operator names, text with `is.` and `between.` prefixes, and number extremes. Check: `decodeFilterParam(encodeFilterParam(rule))` equals the rule | Passed. The only difference is a text rule with `""`, which decodes to no values, as designed. See finding 11 for decoding of odd number tokens |
| Cascader tree | `cascader/tree.ts` | Read only: index, duplicate values, level rows, search trail, selected counts | No issue found by reading. Duplicate values keep the first node and skip its children, as documented |
| Editor commands, range mapping, quote, attachments | `editor/core.ts`, `map-range.ts`, `quote.ts`, `attachments.ts` | Read only | No issue found by reading. These depend on Tiptap and ProseMirror state, which needs a browser or a document to run |
| Filter matching, editor bindings, summaries | `filters/rules.ts`, `editor.ts`, `presentation.ts` | Read, plus the date check in finding 10 | One defect (10). Range ends are swapped when reversed, as documented |
| Editable, video player, internal helpers | `editable/index.ts`, `video-player/*`, `internal/resolve.ts`, `change-details.ts`, `random-id.ts` | Read only | No issue found. Editable and the video player only re-export. `createChangeDetails` keeps its `isCanceled` getter |
| Relative time | `relative-time/core.ts` | 30,000 random dates (past and future, from 1 second to 1 year) in 6 time zones (including DST and half-hour offsets) and 4 locales (including `fa-IR` and `ar`), with random `maxUnits`, `numeric`, `threshold`, `nowThreshold` and `format`. Checks: `nextChange` is after now, and the text does not change before `nextChange` (sampled at +1 ms, the middle and `nextChange - 1`). Duration parts stay in range | Passed. The only differences are the relative and duration unit names in the observation above |
| Image props and loaders | `image/core.ts` | Read, plus probes of `cloudflareLoader`, `getImageProps` with crop options, and `blankImage` | One defect (12), and the observations above |
| QR code | `qr-code/core.ts` | Scan-back with resvg and jsQR for 4 levels (L, M, Q, H) × logo size 0, 0.15 and 0.3 × 40 random values of 8 to 400 characters | One defect (13). Every other combination read back |
| Filter adapters and pickers | `filters/adapters.ts`, `pickers.ts` | Read only | No defect. The observations above |
| Editor link form | `editor/link/core.ts` | Probed 13 inputs through `normalizeLinkHref` and the Link extension's `isAllowedUri`, including script schemes | One defect (14). Script schemes are refused |
| Editor references | `editor/reference/core.ts` | Probed labels with invisible characters, a cut emoji, JSON with `nodeSize` and a 20,000-level nested document | One defect (15). Deep nesting is fine |
| Block menu actions, markdown clipboard | `editor/block-menu/core.ts`, `editor/markdown/clipboard.ts` | Read only | No issue found by reading. They need a ProseMirror document to run |
| Dropzone router | `dropzone/router.ts` | Read only | A disabled zone under the pointer still receives, and rejects with `disabled`, as documented. One browser-dependent observation above |
| SVG export | `internal/svg-export.ts` | Read only | Two cosmetic observations above |

The 3-file upload model passed because it cannot reach finding 1. That needs a batch add and at least 4 files.

## Bounds and assumptions

- Upload: concurrency 2, 3 to 4 files, up to 2 attempts per file, and one file whose handler throws synchronously. Bytes loaded are not modeled, only the status. `clear`, `previewUrl` and `subscribe` are not modeled.
- A 5-file upload model with all actions ran out of heap (4192 MB). To check larger sizes, use `@symmetric` on the id type or `@view`.
- Carousel: 1 to 3 positions. A `NaN` or fractional `value` is not modeled. `clampCarouselValue(NaN, n)` would return `NaN`, because `Math.trunc`, `Math.max` and `Math.min` all pass `NaN` through. No caller was checked.
- Pagination: pages 1 to 10, page counts 1 to 10, 0 to 2 siblings and 0 to 2 boundaries.
- Stepper: four steps (`a` required, `b` optional and removable, `c` required, `d` a review step), tokens below 6 (a `@constraint`, so a bug that needs more moves is outside the search), three guard outcomes, stale and fresh tokens, issues on `a` or `c`, and toggling `b`. `RESTORE` and `SYNC` events and flows with more steps are not modeled. The first stepper run reported a violation that came from my model, not the code: I flipped the flow before calling `reduce`, so the old and new flows matched. The corrected model passes.
- Composer delivery: two operation ids, up to three submits, and a send that can return a receipt for a different operation. A send that throws is modeled as an `uncertain` receipt. The `accept()` callback and the `signal` are not modeled.
- The tag, attachment and slider checks are bounded fuzz or enumeration runs, not model checking. They show no violation in the cases tried.
- A pass applies only to the explored model and bounds.

## Upload model (rerunnable)

Save as `upload4.tla.ts` and run `vp exec tla upload4.tla.ts -noTE`. It fails `withinConcurrency` in 2 states.

```ts
type Id = "a" | "b" | "c" | "d";
type Status =
  | "absent"
  | "queued"
  | "uploading"
  | "processing"
  | "done"
  | "error"
  | "canceled"
  | "gone";

const CONCURRENCY = 2;
const IDS: Id[] = ["a", "b", "c", "d"];

let status: Record<Id, Status> = {
  a: "absent",
  b: "absent",
  c: "absent",
  d: "absent",
};
let attempt: Record<Id, number> = { a: 0, b: 0, c: 0, d: 0 };
let ctrl: Record<Id, number> = { a: 0, b: 0, c: 0, d: 0 };
let inflight: Record<Id, number[]> = { a: [], b: [], c: [], d: [] };
let order: Id[] = [];

const isActive = (s: Status) => s === "uploading" || s === "processing";
const running = () => IDS.filter((id) => isActive(status[id])).length;

const start = (id: Id) => {
  const next = attempt[id] + 1;
  attempt = { ...attempt, [id]: next };
  ctrl = { ...ctrl, [id]: next };
  status = { ...status, [id]: "uploading" };
  if (id === "a") {
    // handler throws synchronously: `catch` runs before the first await
    ctrl = { ...ctrl, [id]: 0 };
    status = { ...status, [id]: "error" };
    pump();
  } else {
    inflight = { ...inflight, [id]: [...inflight[id], next] };
  }
};

const pump = () => {
  let free = CONCURRENCY - running();
  const snapshot = order;
  for (const id of snapshot) {
    if (free <= 0) return;
    if (status[id] === "queued") {
      start(id);
      free -= 1;
    }
  }
};

export const addAll = () => {
  const fresh = IDS.filter((id) => status[id] === "absent");
  if (fresh.length === 0) return;
  for (const id of fresh) status = { ...status, [id]: "queued" };
  order = [...order, ...fresh];
  pump();
};

export const cancel = (id: Id) => {
  if (!(status[id] === "queued" || isActive(status[id]))) return;
  ctrl = { ...ctrl, [id]: 0 };
  status = { ...status, [id]: "canceled" };
  pump();
};

const settle = (id: Id, k: number, to: Status) => {
  inflight = { ...inflight, [id]: inflight[id].filter((x) => x !== k) };
  if (ctrl[id] !== k) return;
  ctrl = { ...ctrl, [id]: 0 };
  status = { ...status, [id]: to };
  pump();
};

export const resolveRequest = (id: Id, k: 1 | 2) => {
  if (!inflight[id].includes(k)) return;
  settle(id, k, "done");
};

export const rejectRequest = (id: Id, k: 1 | 2) => {
  if (!inflight[id].includes(k)) return;
  settle(id, k, "error");
};

export const withinConcurrency = () => running() <= CONCURRENCY;
```

## Next candidates

Not audited yet:

- `parts.tsx` of `image`, `qr-code` and `relative-time`, and `clock.ts`. Not read.
- `message-scroller/controller.ts` (1,328 lines), `editor/suggestion`, `editor/block-type/convert.ts`, `tag-creation/use-tag-creation.ts`, `table-of-contents/use-scroll-spy.ts` and `internal/thumbhash.ts`. Not read, or read in part. Most need a DOM or a ProseMirror document.
- `editor/client.ts` and the Tiptap-bound parts, which need a document to run. `editable/parts.tsx` and `cascader/parts.tsx`, which hold the React behavior.
- A deeper upload and attachment model that includes `retry`, `remove` and `sync` with the synchronous-throw handler, once finding 1 is decided. Use `@symmetric` on the id type to fit more files in memory.
- A model for the TLA-ts `@view` and `@symmetric` tags on the stepper, to raise the token bound above 6.

Also consider a `vp run` script and CI step for `tla` models once they live in the repo, for example `packages/react/test/*.tla.ts`. A model there would have to import with the `#` aliases, which plain Node reads only through exact keys (see `AGENTS.md`).
