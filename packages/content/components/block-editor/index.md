---
title: "Block Editor"
description: "A styled Tiptap editor for block documents."
---

The Block Editor supports paragraphs, headings, bulleted, numbered, and to-do lists, quotes, code blocks, toggles, callouts, tables, and dividers. Select text to reveal the toolbar for bold, italic, underline, strikethrough, inline code, highlight, and link. The link button opens a URL field for the selection or the link around the caret. Press Enter to apply, Escape to cancel, or remove the link to keep its text. Type `/` at the start of a line or after a space to open the insert menu. Search by label or keyword, including phrases such as `/code block` and `/horizontal rule`. Use the arrow keys to browse, Enter to insert, or Escape to dismiss. Build a custom surface from the [editor parts](/docs/editor/rich-text-editor) it composes, or from the [headless Editor](/docs/react/editor).

```tsx
import { BlockEditor } from "@erbium/ui/blocks/block-editor";

<BlockEditor label="Document" defaultValue="<p>Start writing here.</p>" />;
```

`defaultValue` initializes the document. Use `onDocumentChange` to receive immutable ProseMirror documents (serialize with `doc.toJSON()` when saving) or `readOnly` to display the document without editing.

Click **+** beside a block or choose **Block actions → Insert block**. The chosen type fills an empty line or appears after the entire block. Dismissing the menu leaves the document unchanged.

Choose **Turn into** from the selection toolbar, the grip or **Block actions** to change the block type. Inside a list, the caret targets the current item and the grip targets the whole list. Choices that would discard formatting, nested items or a completed task are disabled.

Hover over a block and drag its six-dot handle to reorder the document. Click the handle to duplicate, delete, or move the hovered top-level block. Use **Block actions** above the editor to perform the same actions on the block containing the cursor with the keyboard. Use **Undo** and **Redo** above the document to step through changes. Toggle the checkbox to complete a task. Move actions are disabled at the corresponding document edge.

Click the icon of a callout to choose its tone. With the caret in a table, **Block actions → Table** adds and removes rows and columns. Press Tab to move to the next cell; in the last one it adds a row.

Use the code panel header to choose the language saved in a Markdown fence. **Copy code** copies only the source and remains available in read-only documents.

Paste Markdown as text to create formatted blocks. Copy a selection into a plain-text app to get Markdown. See [Markdown clipboard](/docs/react/editor#markdown-clipboard) for supported content.
