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
  <Editor.BlockHandle>
    <Editor.BlockMenu>
      <Editor.BlockMenuTrigger aria-label="Block actions" />
      {/* Base UI Menu.Portal with Editor.BlockAction items */}
    </Editor.BlockMenu>
  </Editor.BlockHandle>
  <Editor.SlashMenu items={items}>
    <Editor.SlashMenuPopup aria-label="Insert block">
      {(item) => <Editor.SlashMenuItem>{item.label}</Editor.SlashMenuItem>}
    </Editor.SlashMenuPopup>
  </Editor.SlashMenu>
</Editor.Root>;
```

## API

| Part | Purpose |
| --- | --- |
| `Editor.Root` | Owns an instance when given `extensions` and a `label`. Pass `defaultContent` for the initial document or `readOnly` to disable editing. Pass `editor` instead to render a consumer-owned instance. |
| `Editor.Content` | Mounts the editing surface. Render one per editor. |
| `Editor.Toolbar` | Groups formatting controls and manages keyboard navigation through Base UI. |
| `Editor.SelectionToolbar` | Shows a Base UI toolbar at the current text selection, or at a caret inside a link, using Tiptap’s BubbleMenu. |
| `Editor.Command` | Runs `toggleBold`, `toggleItalic`, `toggleUnderline`, `toggleStrike`, `toggleCode`, or `toggleHighlight` when available. Exposes active state with `aria-pressed` and `data-pressed`. |
| `Editor.Link` | Edits the link on the selected text, or the whole link around a caret. Opening captures the target, maps it across document changes, and closes when its text is removed. |
| `Editor.LinkTrigger` | Toolbar button that opens the link form. Enabled for a text selection or a caret in a link, and pressed inside a link, with `aria-pressed` and `data-pressed`. |
| `Editor.LinkPopup` | Base UI popover for the form. Inside `Editor.SelectionToolbar` it portals into the toolbar so the toolbar stays open while the form has focus. |
| `Editor.LinkForm` | Applies the URL on submit in one undoable change. A bare host such as `erbium.dev` gets `https://`. An unsupported URL keeps the form open and marks the input invalid. |
| `Editor.LinkInput` | URL field, prefilled with the existing link. |
| `Editor.LinkRemove` | Removes the link and keeps its text. Renders only when the target contains a link. |
| `Editor.SlashMenu` | Opens an insertion menu on `/`. Items provide a block action, label, and optional search keywords. The menu supports multi-word queries and filters out commands unavailable in the current editor. The editor keeps focus: Arrow keys move, Enter inserts, and Escape dismisses. A new `items` array does not reset an open menu. |
| `Editor.SlashMenuPopup` | The listbox of matching items, rendered at the slash while the menu is open. Its children function receives each item; without one it renders the labels. |
| `Editor.SlashMenuItem` | An option for the current item. The highlighted option has `aria-selected` and `data-highlighted`. |
| `Editor.BlockAction` | Base UI menu item that duplicates, deletes, or moves the top-level block containing the selection. Actions are `duplicate`, `delete`, `moveUp`, and `moveDown`. |
| `Editor.BlockHandle` | Tiptap’s native drag handle at the leading edge of the hovered top-level block. Drag it to reorder blocks. |
| `Editor.BlockMenu` | Base UI menu root inside `Editor.BlockHandle`. Opening selects the hovered block, so `Editor.BlockAction` items apply to it, and holds the handle in place until the menu closes. |
| `Editor.BlockMenuTrigger` | The grip. A click opens the menu, and the same press can start a native drag. |

The block preset enables Tiptap Link with clicks kept in the editor. Apply, Remove, and Escape return focus to the text. The link trigger is disabled in read-only mode and in external editors without the Link extension.

The block preset draws each to-do item with a Base UI checkbox beside its content. Pass `taskCheckbox` to `createBlockEditorExtensions` to supply a styled checkbox that accepts Base UI Checkbox root props. The document JSON and HTML match Tiptap's TaskItem.

Use `onDocumentChange` on Root to receive the updated document as Tiptap JSON in either ownership mode. Root shares the editor instance with its parts. Inside Root, `useEditorInstance()` returns that instance or `null` while it initializes. Tiptap still owns the document and selection; controls subscribe to the editor state they read. For external instances, configure the editable element's accessible name and read-only state when creating the editor. The owner remains responsible for destroying it.
