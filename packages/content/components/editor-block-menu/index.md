---
title: "Block Menu"
description: "A drag grip beside each block with a menu of block actions."
---

Use a block menu to reorder blocks by dragging and to duplicate, move, or delete them. The grip appears at the leading edge of the block under the pointer.

## Usage

```tsx
import { editorCommands } from "@erbium-ui/react/editor";
import { MenuContent } from "@erbium/ui/components/menu";
import {
  EditorBlockMenu,
  EditorBlockMenuHandle,
  EditorBlockMenuItem,
  EditorBlockMenuTrigger,
} from "@erbium/ui/editor/editor-block-menu";

<EditorBlockMenuHandle>
  <EditorBlockMenu>
    <EditorBlockMenuTrigger aria-label="Block actions" />
    <MenuContent align="start" side="inline-start">
      <EditorBlockMenuItem command={editorCommands.duplicateBlock}>
        Duplicate
      </EditorBlockMenuItem>
      <EditorBlockMenuItem command={editorCommands.deleteBlock}>
        Delete
      </EditorBlockMenuItem>
    </MenuContent>
  </EditorBlockMenu>
</EditorBlockMenuHandle>;
```

Place `EditorBlockMenuHandle` inside `Editor`. Leave room for the grip with leading padding on the document, such as `[&_.tiptap]:ps-12` on `EditorContent`. Open the menu with Erbium's `MenuContent`, and add separators or groups from [Menu](/docs/components/menu) as needed.

## Search

Pass `searchable` to filter the actions as you type, the same way as a searchable [Menu](/docs/components/menu). Put a `MenuSearch` at the top of the content and the items in a `MenuList`, with a `MenuEmpty` for no matches.

```tsx
<EditorBlockMenu searchable>
  <EditorBlockMenuTrigger aria-label="Block actions" />
  <MenuContent align="start" side="inline-start">
    <MenuSearch aria-label="Search block actions" />
    <MenuEmpty />
    <MenuList>
      <EditorBlockMenuItem command={editorCommands.duplicateBlock}>
        Duplicate
      </EditorBlockMenuItem>
      <EditorBlockMenuItem command={editorCommands.deleteBlock}>
        Delete
      </EditorBlockMenuItem>
    </MenuList>
  </MenuContent>
</EditorBlockMenu>
```

Items match on their text. Give an item a `label` to match on different text, such as when its content includes an icon or shortcut. Filtering hides empty `MenuGroup`s but not separators, so group the actions instead of separating them. The query clears when the menu closes.

## Actions

| Action | Effect |
| --- | --- |
| `duplicate` | Inserts a copy below the block. |
| `moveUp`, `moveDown` | Swaps the block with its neighbor. Disabled at the start or end of the document. |
| `delete` | Removes the block. |

Each action is one undoable change. Actions apply to top-level blocks, so a list moves as a whole.

## Behavior

- **Position.** The grip is centered on the first line of the hovered block, so it lines up with the text of a paragraph, a heading, or the first item of a list.
- **Drag.** Drag the grip to reorder blocks. A drop indicator shows where the block will land, and the dropped block stays selected. When a selection spans several blocks including the hovered one, dragging moves them all. Typing hides the grip until the pointer moves again.
- **Menu.** Clicking the grip selects the block and opens the menu. The grip stays in place, and cannot be dragged, until the menu closes.
- **Keyboard.** The grip is skipped by Tab, because dragging needs a pointer. `EditorBlockMenuItem` also works in any Base UI menu, such as one in a toolbar. There it acts on the block containing the selection, so keyboard users can reach the same actions.
- **Direction.** The grip follows the reading direction and sits on the right in right-to-left documents.
- **Read-only.** The menu does not open.

## API

| Part | Props |
| --- | --- |
| `EditorBlockMenuHandle` | `className`, `children`. Tiptap's drag handle, positioned beside the hovered block. |
| `EditorBlockMenu` | `searchable`, plus Base UI `Menu.Root` props except `modal`. |
| `EditorBlockMenuTrigger` | Base UI `Menu.Trigger` props. Defaults to a six-dot grip. |
| `EditorBlockMenuItem` | `command`, such as `editorCommands.duplicateBlock`, plus Base UI `Menu.Item` props such as `label` for filtering. |
