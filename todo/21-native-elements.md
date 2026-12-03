# 21 — Native elements

`erbium-controls/use-component` (`scripts/controls-lint.mjs`) keeps raw `select`, `label`, `form` and `button` inside the component that owns them, keeps `input`, `textarea`, `kbd`, `table`, `fieldset`, `legend` and `pre` inside `packages/ui` components and blocks, and keeps `a` out of the showcase and apps unless it is a `render` prop's value. `packages/react` is headless and out of scope.

## Open

- [ ] **Streaming chat scroll.** `table-of-contents/examples/table-of-contents-streaming-chat.tsx` scrolls a chat log in a native `overflow-y-auto` box. Decide whether it should build on `MessageScroller` (see [20](./20-chat-experience.md)) rather than `ScrollArea`.

## Kept native on purpose

Each carries an inline lint reason where the rule would flag it.

- **Calendar month and year.** The visible control is `Select`; a hidden native select stays because DayPicker's dropdown handlers take a native select change event.
- **`StepperForm`.** A step submits its TanStack `FormGroup`, not the whole form, so it cannot use `Form`.
- **`use-copy-to-clipboard` demo form.** Enter-to-copy needs only a submit handler, with no fields to validate.
- **Typography specimens.** `reading.tsx`'s table and `typefaces.tsx`'s pre show plain HTML on purpose.
- **Docs skip link.** It must work before the router hydrates.
- **Bubble reactions.** A positioned cutout that holds reaction buttons, not a single label, so `Badge` does not fit.
- **Inline code.** The `text-inline-code` role covers it; no component needed.
- **Component scroll boxes.** Popover, context menu, toast, message scroller, app shell, code block and code panel own their scrolling. The scroll-fade demos and the docs showcase frame are intentional.

2026-12-03: native selects, labels, links, `title` tooltips and hand-built scroll boxes and code chips replaced; `use-button` grown into `use-component`.
