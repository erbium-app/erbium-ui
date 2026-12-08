---
title: "Bubble Menu"
description: "A formatting toolbar that floats at the text selection."
---

Use a bubble menu to keep formatting out of the way until text is selected. Use a static [toolbar](/docs/editor/editor) when the controls should always be visible.

## Usage

```tsx
import { editorCommands } from "@erbium-ui/react/editor";
import {
  createEditorExtensions,
  Editor,
  EditorContent,
  EditorToolbarButton,
} from "@erbium/ui/editor/editor";
import { EditorBubbleMenu } from "@erbium/ui/editor/editor-bubble-menu";

<Editor extensions={extensions} label="Notes">
  <EditorContent />
  <EditorBubbleMenu aria-label="Text formatting">
    <EditorToolbarButton command={editorCommands.bold} aria-label="Bold">
      <Icon name="bold" />
    </EditorToolbarButton>
  </EditorBubbleMenu>
</Editor>;
```

Place `EditorBubbleMenu` anywhere inside `Editor`. Fill it with the same parts as a static toolbar: `EditorToolbarButton`, [Toolbar](/docs/components/toolbar)'s `ToolbarGroup` and `ToolbarSeparator`, and the [link](/docs/editor/editor-link) trigger.

## Behavior

- The menu appears above a text selection in an editable, focused editor, and above a caret inside a link so the link can be edited.
- It hides when the selection collapses, when the editor loses focus to anything outside the menu, and in read-only mode.
- It is a Base UI toolbar. Tab moves from the editor into the menu, arrow keys move between its controls, and pressing a command keeps the selection.
- A link popup inside the menu renders within it, so the menu stays open while the link form has focus.

## API

| Part | Props |
| --- | --- |
| `EditorBubbleMenu` | Base UI `Toolbar.Root` props, such as `aria-label` and `className`. |
