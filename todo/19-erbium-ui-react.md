# 19 — `@erbium-ui/react` headless package

Reviewed 2026-12-11. The package is published (0.4.0) with Cascader, Filters, Editable, Pagination, Carousel, Slider, Stepper, Segmented Control, Editor and others, and the release scripts (`vp run release`, `release:check`) exist. This file lists what is left. Conventions are in `AGENTS.md` under "React primitives".

`@erbium-ui/react` is the unstyled package that owns behavior with a wide API, the way Base UI owns Menu and Select; `packages/ui` is the styled registry and closes the API ([18](./18-closed-apis.md)). Primitives are redesigned, not moved: design stays in `packages/ui`, and only function and reactions become parts. Questionnaire stays on `@shadcn/react/questionnaire`.

## Open

- [ ] **Message Scroller primitive.** `packages/ui/src/components/message-scroller.tsx` still wraps `@shadcn/react/message-scroller`. Rebuild it as `@erbium-ui/react/message-scroller`; scope and defects are in [20](./20-chat-experience.md).
- [ ] **Step indicator primitive.** `packages/ui/src/blocks/step-indicator.tsx` holds the behavior. Move it into a primitive (spec below) and share one frame clock with Carousel.
- [ ] **Date input primitive.** Spec below.
- [ ] **Later:** Sidebar provider, Breadcrumb overflow.
- [ ] **CLI upgrades the range.** `erbium update` reports a declared `@erbium-ui/react` range that no longer satisfies the registry's but does not install it. Make `update` install the requested range, with `--skip-install` keeping the report. Check the current behavior first.
- [ ] **Trusted publishing and changesets.** Confirm whether a GitHub Actions trusted publisher and independent versions for `@erbium-ui/cli` and `@erbium-ui/react` are in place (`feat: react package release workflow`); if not, set them up with `npm publish --provenance`.
- [ ] **React peer range.** The package calls `useEffectEvent` (React 19.2) but declares `react >=19`. Raise the peer range to `>=19.2` with a version bump. Tracked also in [24](./24-import-and-lint-follow-ups.md).

Each primitive ships pure tests, jsdom interaction tests for every keyboard row and controlled/uncontrolled state, and server render tests. Each step replaces the matching `packages/ui` component with a styled wrapper on the primitive, keeping the exported Erbium API, and regenerates the registry.

## Step indicator

An ordered list of steps with one current step, optionally advancing on a clock. Used alone, inside a questionnaire, and as the carousel's indicator.

### Parts

**Root** — `<ol>`.

| Prop | Type | Default |
| --- | --- | --- |
| `value` / `defaultValue` / `onValueChange(index, details)` | `number`, 0-based | `0` |
| `count` | `number` | number of `Item`s |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |
| `autoplay` | `boolean \| { duration?: number; loop?: boolean }` | `false` |
| `progress` | `number` 0–1 | controlled fill; takes precedence over autoplay |
| `navigation` | `"free" \| "visited" \| "none"` | `"free"` — which steps can be pressed |

The current step's fill is written to `--step-progress` on the Root and on the current Item, every frame, with no re-render. Autoplay pauses while the Root is hovered, while the page is hidden and under reduced motion.

**Item** — `<li>` containing a `<button>` (via `render` for links). `index` prop (defaults to order). `data-status="complete" | "current" | "upcoming"`, `aria-current="step"`. Arrow keys move focus between pressable items (roving tab index).

**ItemIndicator** — `<span>` for the dot or number, with the same data attributes.

**Separator** — `<span aria-hidden>` between items, with `data-status` of the item before it.

### What Erbium's registry closes

Two looks (`steps`, `dots`), horizontal only in the carousel.

## Date input

A text field that reads and writes dates in the reader's locale, for a single date or a range. The calendar is not part of it; a registry binds any calendar through the hook.

### Parts

**Root** — `<div>`.

| Prop | Type | Default |
| --- | --- | --- |
| `mode` | `"single" \| "range"` | `"single"` |
| `value` / `defaultValue` / `onValueChange(value, details)` | `Date \| undefined` or `{ from?: Date; to?: Date } \| undefined` |  |
| `locale` | BCP 47 | page locale |
| `formatOptions` | `Intl.DateTimeFormatOptions` | `{ dateStyle: "medium" }` |
| `parse` | `(text, locale) => Date \| undefined` | built-in locale-aware parser |
| `min`, `max`, `disabled`, `readOnly`, `required`, `name` |  | `name` submits ISO (`2026-11-18` or `2026-11-18/2026-11-30`) |

**Input** — `<input>`. Holds free text while typing. Enter or blur parses and commits: valid text sets the value and is rewritten in the canonical format, invalid text reverts and sets `data-invalid` until the next edit. Escape reverts.

**Clear** — `<button>`, rendered when there is a value.

`useDateInput()` → `{ state: { value, text, month, mode }, actions: { selectDay(day), setMonth(month), commitText(text), clear } }`. `selectDay` in range mode sets the start, then the end, swapping them when the end comes first. A registry passes `month`, `setMonth`, `value` and `selectDay` to its calendar.

Pure: `parseDate`, `parseDateRange`, `formatDate`, `formatDateRange`, `toISODate` (from `lib/date.ts`).

### What Erbium's registry closes

Popover with Day Picker calendar, icon trigger, `closeOnSelect`, medium date style.
