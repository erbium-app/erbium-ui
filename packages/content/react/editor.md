---
title: "Editor"
description: "Unstyled Tiptap editor parts for a block document and its formatting controls."
---

Use Editor to compose a Tiptap editing surface and its controls. Use the [styled Block Editor](/docs/blocks/block-editor) for a ready-to-use registry block.

**Import:** `@erbium-ui/react/editor`

## Anatomy

```tsx
import { Editor } from "@erbium-ui/react/editor";
import { createBlockEditorExtensions } from "@erbium-ui/react/editor/presets/block";

const extensions = createBlockEditorExtensions();

<Editor.Root label="Document" extensions={extensions}>
  <Editor.Toolbar aria-label="Text formatting">
    <Editor.Command action="toggleBold">Bold</Editor.Command>
  </Editor.Toolbar>
  <Editor.Content />
</Editor.Root>;
```

## API

| Part | Purpose |
| --- | --- |
| `Editor.Root` | Owns an instance when given `extensions` and a `label`. Pass `defaultContent` for the initial document or `readOnly` to disable editing. Pass `editor` instead to render a consumer-owned instance. |
| `Editor.Content` | Mounts the editing surface. Render one per editor. |
| `Editor.Toolbar` | Groups formatting controls and manages keyboard navigation through Base UI. |
| `Editor.SelectionToolbar` | Shows a Base UI toolbar at the current text selection using Tiptap’s BubbleMenu. |
| `Editor.Command` | Runs `toggleBold`, `toggleItalic`, `toggleUnderline`, `toggleStrike`, `toggleCode`, or `toggleHighlight` when available. Exposes active state with `aria-pressed` and `data-active`. |
| `Editor.SlashMenu` | Opens an insertion menu on `/`. Items provide a block action, label, and optional search keywords. The menu supports multi-word queries and filters out commands unavailable in the current editor. Use Arrow keys to move, Enter to insert, or Escape to dismiss. |
| `Editor.BlockAction` | Base UI menu item that duplicates, deletes, or moves the top-level block containing the selection. Actions are `duplicate`, `delete`, `moveUp`, and `moveDown`. |
| `Editor.BlockDragHandle` | Lets pointer users reorder top-level blocks with Tiptap’s native drag handle. Pass the grip as children. |
| `Editor.BlockDragMenu` | Composes a Base UI menu with the native handle. Pass Base UI trigger props to `trigger` and a menu popup containing `Editor.BlockAction` items as children. Clicking the grip targets the hovered block. Dragging it reorders blocks. |

The block preset draws each to-do item with a Base UI checkbox beside its content. Pass `taskCheckbox` to `createBlockEditorExtensions` to supply a styled checkbox that accepts Base UI Checkbox root props. The document JSON and HTML match Tiptap's TaskItem.

Use `onDocumentChange` on Root to receive the updated document as Tiptap JSON in either ownership mode. Root shares the editor instance with its parts. Inside Root, `useEditorInstance()` returns that instance or `null` while it initializes. Tiptap still owns the document and selection; controls subscribe to the editor state they read. For external instances, configure the editable element's accessible name and read-only state when creating the editor. The owner remains responsible for destroying it.
