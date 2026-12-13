---
title: "Selection Popover"
description: "A toolbar at a text selection, and panels that keep the selection while they have focus."
---

Use a selection popover for actions on selected text, such as quoting part of a reply, asking about it, or commenting on it. The toolbar appears above the selection once the pointer is released. A panel opens below the selection's block, as wide as the block, and keeps the selection highlighted while focus is in it. The [unstyled Selection Popover](/docs/react/selection-popover) in `@erbium-ui/react` holds the behavior.

**Import:** `@erbium/ui/components/selection-popover`

## Usage

```tsx
import { useDomSelectionSource } from "@erbium-ui/react/selection-popover";
import { Input } from "@erbium/ui/components/input";
import {
  SelectionPopover,
  SelectionPopoverPanel,
  SelectionPopoverToolbar,
  SelectionPopoverTrigger,
} from "@erbium/ui/components/selection-popover";
```

```tsx
const container = useRef<HTMLDivElement>(null);
const source = useDomSelectionSource(container);

<div ref={container}>
  <p data-selection-block="">{reply}</p>
</div>

<SelectionPopover source={source}>
  <SelectionPopoverToolbar aria-label="Selection">
    <SelectionPopoverTrigger view="ask">Ask</SelectionPopoverTrigger>
  </SelectionPopoverToolbar>
  <SelectionPopoverPanel value="ask" aria-label="Ask about the selection">
    <Input aria-label="Question" placeholder="Ask about this" />
  </SelectionPopoverPanel>
</SelectionPopover>;
```

Mark the blocks a panel should align with, such as messages or paragraphs, with `data-selection-block`. Without one, the panel spans the container. In an editor, use [`EditorSelectionPopover`](/docs/editor/editor-selection-popover) in place of `SelectionPopover`.

## Behavior

- The toolbar opens for text selected inside the container and closes when the selection collapses. Escape hides it until the selection changes.
- Pressing the toolbar keeps the selection, so its buttons act on the selected text.
- A panel takes focus and keeps the selection highlighted with `::highlight(selection-popover)`. Escape returns to the toolbar and restores the selection; a press outside closes it.

## API

| Component | Props |
| --- | --- |
| `SelectionPopover` | `source`, and the optional `view`, `defaultView`, and `onViewChange`. |
| `SelectionPopoverToolbar` | [Toolbar](/docs/components/toolbar) props, placement props (`side`, defaulting to `top`, `align`, `sideOffset`, `anchor`), and `value`, defaulting to `"toolbar"`. |
| `SelectionPopoverTrigger` | A toolbar button with a `view` matching the target panel's `value`. |
| `SelectionPopoverMenu` | A menu view with `value`, popup props, and placement props. Wrap it in Base UI’s `Menu.FilterProvider` for a [filterable prompt](/docs/editor/editor-selection-popover#ask-ai). |
| `SelectionPopoverMenuList` | A Base UI `Menu.List` for `MenuItem` and `MenuSub` inside a selection menu. |
| `SelectionPopoverActions` | A vertical toolbar with the menu popup styles. Give it an accessible name. |
| `SelectionPopoverAction` | A toolbar button with the menu item styles. Pass `render={<MenuTrigger />}` to open a nested menu. |
| `SelectionPopoverPanel` | Set `layout="stack"` to stack separate surfaces such as a prompt and actions. The default `"panel"` gives them one shared surface. Accepts `value`, popup props, and placement props. It defaults to `side="bottom"`, `align="start"`, and the selection's block as its anchor. |
