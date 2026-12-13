---
title: "Selection Popover"
description: "Headless popovers beside a text or editor selection: a toolbar while the selection is live, and panels that hold it."
---

A selection popover follows a selection and shows one view at a time beside it. The default view, usually a toolbar, opens once the pointer is released and closes when the selection collapses. Other views, such as a prompt panel, take focus and hold the selection: it stays painted while focus is in the panel, and Escape returns to the toolbar with the selection restored.

Each view is a Base UI popover, so it tracks its anchor through scrolling, resizing, and layout changes, flips at the viewport's edge, and animates with Base UI's data attributes. A source supplies the selection: `useDomSelectionSource` for text in a container, such as a chat transcript, and `useEditorSelectionSource` from `@erbium-ui/react/editor` for a Tiptap editor.

Use the [styled Selection Popover](/docs/components/selection-popover) for Erbium's toolbar and panel.

**Import:** `@erbium-ui/react/selection-popover`

## Anatomy

```tsx
import { Toolbar } from "@base-ui/react/toolbar";
import {
  SelectionPopover,
  useDomSelectionSource,
} from "@erbium-ui/react/selection-popover";

const Transcript = () => {
  const container = useRef<HTMLDivElement>(null);
  const source = useDomSelectionSource(container);

  return (
    <>
      <div ref={container}>{messages}</div>

      <SelectionPopover.Root source={source}>
        <SelectionPopover.View value="toolbar">
          <SelectionPopover.Portal>
            <SelectionPopover.Positioner side="top" sideOffset={8}>
              <SelectionPopover.Popup>
                <Toolbar.Root aria-label="Selection">
                  <SelectionPopover.Trigger
                    view="ask"
                    render={<Toolbar.Button />}
                  >
                    Ask
                  </SelectionPopover.Trigger>
                </Toolbar.Root>
              </SelectionPopover.Popup>
            </SelectionPopover.Positioner>
          </SelectionPopover.Portal>
        </SelectionPopover.View>

        <SelectionPopover.View value="ask">
          <SelectionPopover.Portal>
            <SelectionPopover.Positioner
              anchor="block"
              side="bottom"
              align="start"
            >
              <SelectionPopover.Popup aria-label="Ask about the selection">
                <input aria-label="Question" />
              </SelectionPopover.Popup>
            </SelectionPopover.Positioner>
          </SelectionPopover.Portal>
        </SelectionPopover.View>
      </SelectionPopover.Root>
    </>
  );
};
```

## Views

| View | Opens | Focus | Selection |
| --- | --- | --- | --- |
| The default view, `defaultView` | When a selection is made, after the pointer is released | Stays in the content. A press inside it keeps the selection. | Live: it follows the selection. |
| Any other view | With `Trigger` or `setView` from `useSelectionPopover` | Moves into the popup, like any popover | Held: painted while focus is in the popup, and restored on Escape |

Closing a view:

- **Escape or `SelectionPopover.Close`** hides the default view until the selection changes. From another view it returns to the default view and restores the selection.
- **A press outside, or focus leaving** ends the session. A press in the content itself is the selection's to handle, so selecting new text moves the popover instead of closing it.
- **Focus leaving the content** for anything but the popover hides the default view.

## API

### Root

Holds the selection's session and the open view. It renders no element.

| Prop | Type | Description |
| --- | --- | --- |
| `source` | `SelectionSource` | The selection to follow. |
| `view` | `string` | The open view, to control it. |
| `defaultView` | `string` | The view a new selection opens. Defaults to `"toolbar"`. |
| `onViewChange` | `(view, details) => void` | Called when the view changes. `details.reason` is `trigger-press`, `imperative-action`, `escape-key`, `outside-press`, `focus-out`, or `close-press`; `details.cancel()` keeps the current view. |

### View

A Base UI `Popover.Root`, open while it is the root's view and the selection is active. It takes `value` and the popover's `modal`, `actionsRef`, `onOpenChange`, and `onOpenChangeComplete`. `onOpenChange` runs before the view reacts, and `details.cancel()` stops it from reacting.

### MenuView, MenuPositioner, MenuInput

Use `MenuView value="ask"` in place of `View` for a held menu. Compose it with Base UI’s `Menu.Portal`, `SelectionPopover.MenuPositioner` (defaults to `anchor="block"`), `Menu.Popup finalFocus={false}`, and `Menu.List`. Choosing an item leaves the view open for the next step. Call `back()` or `dismiss()` to finish.

For keyboard filtering, wrap `MenuView` with `Menu.FilterProvider autoHighlight="always"` and place `SelectionPopover.MenuInput` in the popup. It accepts Base UI’s `Menu.Input` props plus `onSubmitValue(value)`, called on Enter for an unmatched, nonempty prompt. The input retains focus while the highlight moves.

### Trigger

`SelectionPopover.Trigger` opens the view named by `view`. It renders a button by default. Pass `render={<Toolbar.Button />}` to join a Base UI toolbar. Prevent the click default or cancel the root's `trigger-press` change to keep the current view.

### Portal, Positioner, Popup

Base UI's popover parts with these defaults:

| Part | Default |
| --- | --- |
| `Portal` | Renders beside the content, so Tab moves from the content into the default view. Pass `container` to render elsewhere. |
| `Positioner` | Use `anchor="selection"` (default), `anchor="block"`, or a custom Base UI anchor. The positioner sets `--anchor-width` for panels as wide as their anchor. |
| `Popup` | The default view's popup does not take focus, and a press inside it, other than in a field, keeps the selection. Other views take focus. Nested popups can portal into it with `useSelectionPopoverPopupElement()`, so focus in them stays inside the view. |

`Arrow` and `Close` are Base UI's popover parts.

### useSelectionPopover

Returns `{ active, view, setView, back, dismiss, anchors }` inside the root. `anchors.selection` is the selected text and `anchors.block` the block that holds the end of the selection.

Call `back()` to restore the selection and return to the default view, or `dismiss()` to end the session until the selection changes. Both respect cancellation in `onViewChange` when leaving a panel. Switching directly between panels keeps the same hold.

### useDomSelectionSource

`useDomSelectionSource(containerRef, { highlight })` follows the page's text selection inside the container.

- The selection counts while both of its ends are inside the container and it holds text.
- `anchors.block` is the closest ancestor of the selection's end with `data-selection-block`, or the container.
- A held selection is painted with the CSS Custom Highlight API under the name `selection-popover`, or `highlight`. Style it with `::highlight(selection-popover)`.

### Sources

A source is an object with `connect`, `subscribe`, `getSnapshot`, `getElement`, `hold`, `release`, `restore`, and `dismiss`. Build one for any other selection, such as a range an agent proposes, with `createSelectionStore()` and `createSelectionAnchor()`.

## Server-safe helpers

The following helpers from `@erbium-ui/react/selection-popover` also run on the server.

- `unionRects(rects)` returns the rectangle around a selection's line rectangles, leaving out the empty ones a range reports at line ends.
- `createSelectionAnchor(measure, contextElement)` turns a function that measures rectangles into a virtual element a positioner can anchor to. It measures again on every read.
