---
title: "Block Editor"
description: "A styled Tiptap editor for paragraphs and headings."
---

The Block Editor supports paragraphs, headings, and undo and redo. Select text to show the floating formatting toolbar. Type `/` at the start of a line or after a space to choose a paragraph or heading. Build a custom surface with the [headless Editor](/docs/react/editor).

```tsx
import { BlockEditor } from "@erbium/ui/blocks/block-editor";

<BlockEditor label="Document" defaultContent="<p>Start writing here.</p>" />;
```

`defaultContent` initializes the document. Use `onDocumentChange` to receive document updates as Tiptap JSON or `readOnly` to display the document without editing.

Hover over a block and drag its six-dot handle to reorder the document. Click the handle to duplicate, delete, or move the hovered paragraph or heading. Use **Block actions** above the editor to perform the same actions on the block containing the cursor with the keyboard. Move actions are disabled at the corresponding document edge.
