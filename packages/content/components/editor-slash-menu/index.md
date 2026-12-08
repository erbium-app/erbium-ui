---
title: "Slash Menu"
description: "An insert menu opened by typing a slash."
---

Use a slash menu to insert blocks without leaving the keyboard. Type `/` at the start of a line or after a space, then type to filter.

## Usage

```tsx
import { editorCommands } from "@erbium-ui/react/editor";
import type { EditorSlashItem } from "@erbium-ui/react/editor";
import {
  EditorSlashMenu,
  EditorSlashMenuItem,
  EditorSlashMenuList,
  EditorSlashMenuPopup,
} from "@erbium/ui/editor/editor-slash-menu";

const items = [
  {
    command: editorCommands.heading1,
    label: "Heading 1",
    keywords: ["h1", "title"],
  },
  {
    command: editorCommands.bulletList,
    label: "Bulleted list",
    keywords: ["ul"],
  },
] satisfies EditorSlashItem[];

<EditorSlashMenu items={items}>
  <EditorSlashMenuPopup>
    <EditorSlashMenuList aria-label="Insert block">
      {(item) => <EditorSlashMenuItem key={item.label} value={item} />}
    </EditorSlashMenuList>
  </EditorSlashMenuPopup>
</EditorSlashMenu>;
```

Place `EditorSlashMenu` inside `Editor`. Define `items` once, outside the component. A new array updates the menu without closing it.

## Items

Each item has a `command` from `editorCommands`, a `label`, and optional `keywords`. The query matches the label or any keyword, so `/h1`, `/title`, and `/heading` all find Heading 1 when its keywords include `h1` and `title`. Items whose command cannot run at the caret are left out; for example, a heading inside a to-do item.

| Action | Inserts |
| --- | --- |
| `paragraph` | Text |
| `heading1`, `heading2`, `heading3` | A heading |
| `bulletList`, `orderedList`, `taskList` | A bulleted, numbered, or to-do list |
| `blockquote` | A quote |
| `codeBlock` | A code block |
| `horizontalRule` | A divider |

`EditorSlashMenuList` calls its children function for each matching item. `EditorSlashMenuItem` shows the item's label unless you pass children, so add icons or hints there.

## Behavior

- The editor keeps focus while the menu is open. Arrow keys move the highlight, Enter inserts, and Escape dismisses the menu. Queries can contain spaces, such as `/code block`.
- Inserting replaces the slash and query with the block, as one undoable change.
- The highlighted item has `aria-selected` and `data-highlighted`, and scrolls into view.
- The menu does not open in read-only mode.

## API

| Part | Props |
| --- | --- |
| `EditorSlashMenu` | `items`, `children`. |
| `EditorSlashMenuPopup` | Div props and `render`. Rendered at the slash while the menu is open. |
| `EditorSlashMenuList` | Div props, `render`, and a children function of `(item, index)`. |
| `EditorSlashMenuItem` | `value` and an optional `index`, button props, `render`, and a `className` that can be a function of `{ highlighted }`. |
