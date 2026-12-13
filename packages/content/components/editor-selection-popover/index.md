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

## Ask AI

Use one filterable menu for the writing and review steps. The input keeps focus while Base UI highlights the first match. Up and Down move the highlight, and Enter activates the highlighted item. When nothing matches, Enter submits the typed prompt. The send button submits the prompt even when it matches a command.

```tsx
import { Menu } from "@base-ui/react/menu";
import { SelectionPopover } from "@erbium-ui/react/selection-popover";
import { MenuItem } from "@erbium/ui/components/menu";
import {
  SelectionPopoverMenu,
  SelectionPopoverMenuList,
  SelectionPopoverTrigger,
} from "@erbium/ui/components/selection-popover";

<EditorSelectionPopover>
  <SelectionPopoverToolbar aria-label="Selection">
    <SelectionPopoverTrigger view="ask">Ask AI</SelectionPopoverTrigger>
  </SelectionPopoverToolbar>
  <Menu.FilterProvider
    autoHighlight="always"
    value={query}
    onValueChange={setQuery}
  >
    <SelectionPopoverMenu value="ask" aria-label="Ask AI">
      <SelectionPopover.MenuInput
        aria-label="Writing prompt"
        onSubmitValue={run}
        readOnly={loading}
      />
      {draft && <EditorSelectionPreview>{draft}</EditorSelectionPreview>}
      {loading ? (
        <output>Writing…</output>
      ) : (
        <SelectionPopoverMenuList aria-label="Actions">
          {actions.map(({ label, onClick }) => (
            <MenuItem key={label} label={label} onClick={onClick}>
              {label}
            </MenuItem>
          ))}
        </SelectionPopoverMenuList>
      )}
    </SelectionPopoverMenu>
  </Menu.FilterProvider>
</EditorSelectionPopover>;
```

Clear the query when generation starts so the review actions are visible when the response arrives. Use `MenuSub`, `MenuSubTrigger` and `MenuSubContent` inside the list for nested choices. Escape closes a submenu first, then returns from the prompt to the selection. Call `back()` from `useSelectionPopover()` to discard, or apply the edit and call `dismiss()` to finish.

Import `EditorSelectionPreview` from the same module as `EditorSelectionPopover`. Pass streamed text as children. The preview wraps inside the editor and the menu follows the block as it grows. For output rendered elsewhere, pass its element to the menu's `anchor`.

## Comments

A comment belongs to the passage selected when the composer opened. Place a `SelectionPopoverTrigger view="comment"` in the same toolbar as your formatting and AI actions. Inside `EditorSelectionPopover`, read the held target and pass its anchor to a regular panel.

```tsx
import { useEditorSelectionTarget } from "@erbium-ui/react/editor";
import { useSelectionPopover } from "@erbium-ui/react/selection-popover";
import { SelectionPopoverPanel } from "@erbium/ui/components/selection-popover";

function CommentPanel() {
  const target = useEditorSelectionTarget();
  const { back, dismiss } = useSelectionPopover();

  return (
    <SelectionPopoverPanel
      value="comment"
      aria-label="Comment"
      anchor={target?.anchor}
      className="w-80"
    >
      <CommentComposer
        disabled={!target}
        onCancel={back}
        onPost={(body) => {
          const selection = target?.getSelection();
          if (!selection) return;

          addThread({ body, selection });
          dismiss();
        }}
      />
    </SelectionPopoverPanel>
  );
}
```

Here `CommentComposer` and `addThread` belong to the app. The example uses an input group and keeps quotes in memory. A rich text composer can use a separate `Editor` with `createComposerExtensions`. The selection target still belongs to the outer document.

- **Draft** — ProseMirror maps the held text or node through edits. Moving the caret does not change the target. When the passage disappears, keep the draft available to copy and disable posting.
- **Save** — Pass the native selection to the thread provider. If saving involves a wait, read `target.getSelection()` again before applying a mark or closing the panel. A missing target means the original draft can no longer attach. Keep the composer open on failure.
- **Saved thread** — Let the provider own thread IDs, replies, permissions, and resolution. Resolve the saved range against the current document. Use `createEditorSelectionAnchor(editor, readSelection)` from `@erbium-ui/react/editor` as the `anchor` of a regular [Popover](/docs/components/popover) to open the thread without selecting its text. Close the popover when the provider loses the range.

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
