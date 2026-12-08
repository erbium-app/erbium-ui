---
title: "Editor"
description: "Styled Tiptap editor parts to compose your own editing surface."
---

## Structure

Editor parts live in `@erbium/ui/editor`, one file per feature. Each file styles the matching parts of the [headless Editor](/docs/react/editor) and names them as Erbium names its other Base UI wrappers: the root takes the bare name, and parts add theirs, as in `Menu` and `MenuItem`. The [Block Editor](/docs/blocks/block-editor) composes all of them.

| File | Parts | Role |
| --- | --- | --- |
| `editor` | `Editor`, `EditorContent`, `EditorToolbar`, `EditorToolbarGroup`, `EditorToolbarSeparator`, `EditorToolbarCommand`, `createEditorExtensions` | Root, document typography, a static toolbar, and mark buttons. The extensions draw to-do items with Erbium's Checkbox. |
| `editor-bubble-menu` | `EditorBubbleMenu` | A floating toolbar at the selection, or at a caret inside a link. |
| `editor-link` | `EditorLink`, `EditorLinkTrigger`, `EditorLinkPopup`, `EditorLinkForm`, `EditorLinkInput`, `EditorLinkRemove` | The link button and its URL form. `EditorLinkPopup` combines the portal, positioner, and popup, as `MenuPopup` does. |
| `editor-slash-menu` | `EditorSlashMenu`, `EditorSlashMenuPopup`, `EditorSlashMenuList`, `EditorSlashMenuItem` | The insert menu opened by `/`. |
| `editor-block-menu` | `EditorBlockMenuHandle`, `EditorBlockMenu`, `EditorBlockMenuTrigger`, `EditorBlockMenuItem` | The drag grip beside each block and its action menu. |

`Editor` and `EditorContent` supply no surface. Frame the editor where you place it.

```tsx
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbar,
  EditorToolbarCommand,
} from "@erbium/ui/editor/editor";

const extensions = createEditorExtensions();

<Editor extensions={extensions} label="Notes">
  <EditorToolbar aria-label="Text formatting">
    <EditorToolbarCommand action="toggleBold" aria-label="Bold" />
  </EditorToolbar>
  <EditorContent />
</Editor>;
```
