---
title: "Selection Popover"
description: "A formatting toolbar that floats at the editor's selection."
---

Use the editor's selection popover to keep formatting out of the way until text is selected. Use a static [toolbar](/docs/editor/rich-text-editor) when the controls should always be visible. It is a [Selection Popover](/docs/components/selection-popover) that follows the editor's selection.

## Usage

```tsx
import { editorCommands } from "@erbium-ui/react/editor";
import { SelectionPopoverToolbar } from "@erbium/ui/components/selection-popover";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
} from "@erbium/ui/editor/editor";
import { EditorSelectionPopover } from "@erbium/ui/editor/editor-selection-popover";

<Editor extensions={extensions} label="Notes">
  <EditorContent />
  <EditorSelectionPopover>
    <SelectionPopoverToolbar aria-label="Text formatting">
      <EditorToolbarButton command={editorCommands.bold} aria-label="Bold">
        <Icon name="bold" />
      </EditorToolbarButton>
    </SelectionPopoverToolbar>
  </EditorSelectionPopover>
</Editor>;
```

Place `EditorSelectionPopover` anywhere inside `Editor`. Fill its toolbar with the same parts as a static toolbar: `EditorToolbarButton`, [Toolbar](/docs/components/toolbar)'s `ToolbarGroup` and `ToolbarSeparator`, and the [link](/docs/editor/editor-link) trigger. Add a `SelectionPopoverPanel` for a panel that holds the selection, such as a prompt.

## Behavior

- The toolbar appears above a text selection once the pointer is released, in an editable, focused editor, and above a caret inside a link so the link can be edited. It stays closed inside code blocks and for selections made while the editor has no focus, such as a block menu selecting its block.
- It hides when the selection collapses, on Escape until the selection changes, when the editor loses focus to anything outside the popover, and in read-only mode.
- It is a toolbar. Tab moves from the editor into it, arrow keys move between its controls, and pressing a command keeps the selection.
- A link form inside the toolbar renders within it, so the toolbar stays open while the form has focus.
- A panel holds the selection: the text keeps a highlight, with `data-selection-held`, while focus is in the panel, and Escape returns to the toolbar with the selection restored.

## API

| Part | Props |
| --- | --- |
| `EditorSelectionPopover` | The [Selection Popover](/docs/components/selection-popover) root props except `source`: `view`, `defaultView`, and `onViewChange`. |
