---
title: "Rich Text Editor"
description: "A rich-text field: the Tiptap editing surface, its document styles, and a static toolbar."
---

Use the editor parts to build a rich-text field from only the controls you need. Use the [Block Editor](/docs/blocks/block-editor) for a complete document editor.

## Parts

The editor is split into one registry file per feature. Each file styles the matching parts of the [headless Editor](/docs/react/editor), and each has its own page.

| Page | Parts | Role |
| --- | --- | --- |
| Rich Text Editor | `Editor`, `EditorContent`, `EditorToolbarButton`, `createEditorExtensions` | The root, the editing surface, and a toolbar button that runs editor commands. Every other part goes inside `Editor`. |
| [Selection Popover](/docs/editor/editor-selection-popover) | `EditorSelectionPopover` | A toolbar that floats at the text selection, and panels that hold it. |
| [Link](/docs/editor/editor-link) | `EditorLink`, `EditorLinkTrigger`, `EditorLinkPopup`, `EditorLinkForm`, `EditorLinkInput`, `EditorLinkRemove` | A toolbar button and form for adding, editing, and removing links. |
| [Slash Menu](/docs/editor/editor-slash-menu) | `EditorSlashMenu`, `EditorSlashMenuPopup`, `EditorSlashMenuList`, `EditorSlashMenuItem` | The insert menu opened by typing `/`. |
| [Block Menu](/docs/editor/editor-block-menu) | `EditorBlockMenuHandle`, `EditorBlockMenu`, `EditorBlockMenuTrigger`, `EditorBlockMenuItem` | The drag grip beside each block and its action menu. |
| [Table of Contents](/docs/editor/editor-table-of-contents) | `EditorTableOfContents` | An outline of the document's headings. |

## Usage

```tsx
import { editorCommands } from "@erbium-ui/react/editor";
import { Toolbar } from "@erbium/ui/components/toolbar";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
} from "@erbium/ui/editor/editor";

const extensions = createEditorExtensions();

<Editor extensions={extensions} label="Notes">
  <Toolbar aria-label="Text formatting">
    <EditorToolbarButton command={editorCommands.bold} aria-label="Bold">
      <Icon name="bold" />
    </EditorToolbarButton>
  </Toolbar>
  <EditorContent />
</Editor>;
```

Create the extensions once, outside the component. `createEditorExtensions` returns the block preset: headings, lists, to-do lists, quotes, code blocks, dividers, links, and highlights. It draws to-do items with Erbium's Checkbox. Pass `extensions` to add your own Tiptap extensions.

`EditorContent` sets the document in Erbium's [typeset](https://ui.shadcn.com/docs/typeset) prose styles, and `styles/editor.css` adds the editor's own: a tighter rhythm, the focus ring, task items, the drop cursor, and node selections. Restyle the document by targeting `[data-slot="editor-content"]` in your CSS.

`Editor` and `EditorContent` supply no surface. Frame the editor where you place it, and pad the document with a class on `EditorContent`, such as `[&_.tiptap]:p-3`.

## Value

`defaultValue` sets the initial document as HTML or Tiptap JSON. The editor owns the document after that, so a new `defaultValue` does not replace it. `onDocumentChange(doc, eventDetails)` receives an immutable ProseMirror document. Call `doc.toJSON()` when saving. `eventDetails.transaction` is the Tiptap transaction behind the change.

```tsx
<Editor
  defaultValue={savedDocument}
  extensions={extensions}
  label="Notes"
  onDocumentChange={(doc) => saveDocument(doc.toJSON())}
>
  <EditorContent />
</Editor>
```

To control the Tiptap instance yourself, create it with `useEditor` and pass it as `editor` instead of `extensions` and `label`. You then set its accessible name and read-only state, and destroy it.

## Read-only

`readOnly` turns off editing and keeps the document's styles. Links open on click, to-do checkboxes are read-only, and toolbar commands, the selection popover, and the slash and block menus are disabled. The root has `data-readonly`.

## Toolbar

Build a static toolbar with [Toolbar](/docs/components/toolbar). Arrow keys move between its controls, and Tab leaves it. Group related controls with `ToolbarGroup` and divide groups with `ToolbarSeparator`.

`EditorToolbarButton` runs a command from `editorCommands`, such as `editorCommands.bold`, or [one of your own](/docs/react/editor#commands). It is pressed while the command is active and disabled when the editor cannot run it. Give each icon button an `aria-label`. The [Link](/docs/editor/editor-link) trigger also works in this toolbar.

## API

| Part | Props |
| --- | --- |
| `Editor` | `extensions` and `label`, or `editor`; `defaultValue`, `onDocumentChange`, `readOnly`, `render`, `className`. |
| `EditorContent` | The editable element's props, such as `className`. |
| `EditorToolbarButton` | `command`, plus Base UI `Toolbar.Button` props. |
