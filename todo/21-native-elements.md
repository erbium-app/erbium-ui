# 21 — Native elements

Reviewed 2026-12-03. Raw `<button>` is gone from `packages/ui`, the showcase and the apps, and `erbium-controls/use-button` (`scripts/controls-lint.mjs`) keeps it out. These are the other native elements and hand-built look-alikes that should go through an Erbium component. `packages/react` is headless and builds its own elements, so it is out of scope.

Where another component owns the look (an `<a>` or Base UI `Button` passed to `render` on Badge, Bubble, Marker or Attachment), the native element is correct.

## Fix

- [ ] **`<select>` → `Select`.** `packages/showcase/src/questionnaire/examples/questionnaire-shortcuts.tsx:43` is an unstyled native select. `packages/ui/src/components/calendar.tsx:157` renders the month and year dropdowns as native selects: decide between the native mobile picker and matching `Select`.
- [ ] **`<a>` → `Link`, or `ButtonLink` when it looks like a button.** Showcase prose: `field/examples/field-group.tsx:35`, `field/examples/field-notification-settings.tsx:32`, `empty/examples/empty-input-group.tsx:37`, `item/examples/item-demo.tsx:32`. Docs: `apps/docs/src/components/doc-page.tsx:106,191`, `markdown.tsx:45`, `shell.tsx:145`. The skip link (`shell.tsx:284`) stays.
- [ ] **`<label>` → `Field` + `FieldLabel`.** `packages/showcase/src/code-block/variants/changing-source.tsx:10` wraps a `Textarea` in a hand-styled label.
- [ ] **`<form>` → `Form`.** Decide whether `use-copy-to-clipboard/examples/use-copy-to-clipboard-demo.tsx:16` (a plain submit handler) should use it, and whether `packages/ui/src/components/stepper.tsx:451` should build on `Form`.

## Allowed in primitives only

These appear only inside the component that owns them. Keep it that way.

- [ ] **`<input>`, `<textarea>`** → `Input`, `Textarea`, `InputGroup`, `NumberField`, `PasswordInput`. Native ones live in control, date-picker, number-field, otp-field, questionnaire and textarea.
- [ ] **`<input type="checkbox" | "radio">`** → `Checkbox`, `RadioGroup`, `Switch`. None today.
- [ ] **`<fieldset>`, `<legend>`** → `FieldSet`, `FieldLegend`. Used by field, button-group and input-group.
- [ ] **`<kbd>`** → `Kbd`. Only `kbd.tsx`.
- [ ] **`<table>`** → `Table`. Only `table.tsx`, plus the prose specimen in `typography/variants/reading.tsx:46`, which shows plain HTML on purpose.
- [ ] **`<pre>`** → `CodeBlock`. Only `code-block.tsx`, plus the typeface specimen in `typography/variants/typefaces.tsx:44`.

## Hand-built look-alikes

- [ ] **Inline code.** `toggle-group/examples/toggle-group-font-weight-selector.tsx:63` styles `<code>` by hand (`rounded-md bg-muted px-1`). Decide whether an inline-code component is worth adding next to the `inline-code` text role.
- [ ] **Badge-like pills.** The bubble reaction (`packages/ui/src/components/bubble.tsx:84`, `rounded-full bg-muted px-1.5`) may belong on `Badge`.
- [ ] **Scroll containers.** 19 `overflow-auto` / `overflow-y-auto` uses where `ScrollArea` may fit, such as `filters/variants/list.tsx:90` and `filters/variants/nested-options.tsx:73`. The scroll-fade demos and the docs showcase frame are intentional.
- [ ] **Native `title` tooltips.** `apps/docs/src/components/shell.tsx:217` and `doc-page.tsx:80,91,145` use `title` where `Tooltip` would match the system. In ui and showcase code `title` is a component prop.
- [ ] **Avatars.** The `<img>` uses are attachment, lightbox, carousel and item media, which is right. Round profile images should be `Avatar`.

Already clean: no hand-built separators (`h-px bg-*`, `<hr>`), no `animate-spin` outside `Spinner`, and no hand-written `role="tab"`, `switch`, `dialog` or `progressbar`. The one `role="separator"` is the sidebar resize rail.

## Guard

- [ ] Grow `use-button` into `erbium-controls/use-component` with a tag-to-component map: `select`, `label` and `form` everywhere outside their own component; `input`, `textarea`, `kbd`, `table` and `fieldset` outside `packages/ui/src/components`; `a` in the showcase and apps unless it is passed to `render`.
