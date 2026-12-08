---
title: "Editor"
description: "Styled Tiptap editor parts to compose your own editing surface."
---

## Structure

Editor parts live in `@erbium/ui/editor`, one file per feature. Each file styles the matching parts of the [headless Editor](/docs/react/editor). The [Block Editor](/docs/blocks/block-editor) composes all of them.

| File | Parts | Role |
| --- | --- | --- |
| `editor` | `Editor`, `EditorContent`, `EditorToolbar`, `EditorCommand`, `createEditorExtensions` | Root, document typography, a static toolbar, and formatting buttons. The extensions draw to-do items with Erbium's Checkbox. |
| `editor-selection-toolbar` | `EditorSelectionToolbar` | A floating toolbar at the selection, or at a caret inside a link. |
| `editor-link` | `EditorLink`, `EditorLinkTrigger`, `EditorLinkPopup`, `EditorLinkForm`, `EditorLinkInput`, `EditorLinkApply`, `EditorLinkRemove` | The link button and its URL form. |
| `editor-slash-menu` | `EditorSlashMenu`, `EditorSlashMenuPopup`, `EditorSlashMenuItem` | The insert menu opened by `/`. |
| `editor-block-menu` | `EditorBlockHandle`, `EditorBlockMenu`, `EditorBlockMenuTrigger`, `EditorBlockAction` | The drag grip beside each block and its action menu. |

`Editor` and `EditorContent` supply no surface. Frame the editor where you place it.

```tsx
import {
  createEditorExtensions,
  Editor,
  EditorCommand,
  EditorContent,
  EditorToolbar,
} from "@erbium/ui/editor/editor";

const extensions = createEditorExtensions();

<Editor extensions={extensions} label="Notes">
  <EditorToolbar aria-label="Text formatting">
    <EditorCommand action="toggleBold" aria-label="Bold" />
  </EditorToolbar>
  <EditorContent />
</Editor>;
```
