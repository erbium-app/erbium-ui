---
title: "Workspace"
description: "Tabbed panes side by side, with tabs you can drag."
---

## Usage

Keep several pages open and compare two of them side by side.

**Import:** `@erbium/ui/components/workspace`

## About

`Workspace` is the workspace of [react-resizable-panels](https://github.com/bvaughn/react-resizable-panels), with chips for tabs and the [resizable](/docs/components/resizable) handle between panes. The library owns the layout model, dragging and the keyboard.

## Composition

```text
Workspace
└── renderTab
    └── WorkspaceTab
        └── ContextMenu
            ├── ContextMenuTrigger, rendering WorkspaceTabTrigger
            │   ├── ChipMedia
            │   ├── WorkspaceTabTitle
            │   └── WorkspaceTabClose
            └── WorkspaceTabMenuContent
                ├── WorkspaceTabRenameItem
                ├── WorkspaceTabMoveToSideItem
                ├── WorkspaceTabCloseItem
                └── WorkspaceTabCloseOthersItem
```

`WorkspaceTab` takes the `tab` that `renderTab` receives, and `WorkspaceTabTrigger` takes its props. They make the trigger a tab and let it be dragged.

## Close button

The selected tab shows its close button, and other tabs show theirs on hover, over the end of the title. Pass `visibility="always"` to `WorkspaceTabClose` to give every tab its own space for the button. Its tooltip says "Close"; change the word with `label`.

## Menu and rename

A right click, a long press or the keyboard's menu key opens a tab's [context menu](/docs/components/context-menu). Rename from the menu, double click the title, or press F2 on the focused tab. Enter or leaving the field saves the name in the layout; Escape keeps the old one.

Close others does not consult `onBeforeModelChange`. To keep tabs with unsaved work, call `event.preventDefault()` in its `onClick` and close them yourself.

## Layout

Pass the first layout as `defaultModel` and save later ones from `onModelChanged`. Drops that would stack one pane above another are refused; pass `disableDrop={false}` to allow them.

## Keyboard

Arrow keys move between tabs, Enter opens one, and Delete closes it. Control+Shift+Page Up or Page Down reorders the focused tab, and Control+M moves it to another pane.

## Motion

A closed tab folds away while the others close in behind it. This is `animateLayout({ items: "collapse" })` from `lib/animate-layout`, so it follows the motion tokens, and it lands at once under reduced motion.

## Leading control

`leading` sits at the start of the first pane's tabs, for a sidebar toggle or window controls when the strips are the header. The other panes' tabs start at the same inset as the space above and below them.

## Drag preview

The preview follows the pointer with the tab's title. In `renderDragPreview`, or for the `preview` of `startExternalDrag`, wrap titles in `WorkspaceDragTitle`, which fades a long one.

## Two panes

At most two panes sit side by side. A drop that would open a third is refused, and "Move to the side" uses the other pane. The imperative API is not limited, so check `maxPanes` before opening a pane yourself. Passing your own `disableDrop` replaces both this rule and the refusal of stacked drops; `isExtraPaneDrop` and `isStackedDrop` keep them.

## Saving the layout

The model is plain JSON. Save it from `onModelChanged`, and restore it through `normalizeWorkspaceModel`, whose `mapTab` drops tabs for pages that no longer exist. Read browser storage only in the browser, so that server rendering matches.

## Rendering

Each page stays mounted while its tab is hidden, and returning to it does not render it again. Keep `renderTabContent` a stable function, such as one declared outside the component.
