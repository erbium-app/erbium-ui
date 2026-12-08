---
title: "Link"
description: "Add, edit, and remove links from an editor toolbar."
---

Use the link parts to let people turn selected text into a link and edit it later. The block preset includes Tiptap's Link extension, so no extra setup is needed.

## Usage

```tsx
import { Button } from "@erbium/ui/components/button";
import {
  EditorLink,
  EditorLinkForm,
  EditorLinkInput,
  EditorLinkPopup,
  EditorLinkRemove,
  EditorLinkTrigger,
} from "@erbium/ui/editor/editor-link";

<EditorLink>
  <EditorLinkTrigger aria-label="Link" />
  <EditorLinkPopup>
    <EditorLinkForm>
      <EditorLinkInput
        aria-label="Link URL"
        placeholder="Paste or type a link"
      />
      <Button size="sm" type="submit">
        Apply
      </Button>
      <EditorLinkRemove aria-label="Remove link" />
    </EditorLinkForm>
  </EditorLinkPopup>
</EditorLink>;
```

Put `EditorLink` in an [`EditorSelectionPopover`](/docs/editor/editor-selection-popover) toolbar or a static [Toolbar](/docs/components/toolbar). The form submits with any submit button, so choose your own label. `EditorLinkTrigger` and `EditorLinkRemove` show icons unless you pass children.

## Behavior

- **Target.** The trigger is enabled for a text selection or a caret inside a link, and pressed inside a link. From a caret, the form edits the whole link.
- **URLs.** The input is prefilled with the existing link. A bare host such as `erbium.dev` gets `https://`. URLs with a scheme, relative paths, and anchors are kept. An empty value, a value with spaces, or text that is not a URL keeps the form open and marks the form and input with `data-invalid`.
- **Undo.** Apply and Remove are one undoable change each. Remove keeps the text.
- **Focus.** Opening focuses the URL field. Apply, Remove, and Escape return focus to the text with the selection unchanged.
- **Edits elsewhere.** The target follows other changes to the document. The form closes if its text is deleted.
- **Clicks.** In an editable document, clicking a link places the caret. In a read-only document, links open.

`EditorLinkRemove` renders only when the target contains a link.

## API

| Part | Props |
| --- | --- |
| `EditorLink` | `onOpenChange`, `onOpenChangeComplete`, `children`. |
| `EditorLinkTrigger` | Base UI `Toolbar.Button` props. Defaults to a link icon. |
| `EditorLinkPopup` | Base UI `Popover.Popup` props, plus `side`, `align`, and `sideOffset` for the positioner and `container` for the portal. Opens below the trigger, aligned to its start. |
| `EditorLinkForm` | Form props, `render`, and a `className` that can be a function of `{ invalid }`. |
| `EditorLinkInput` | Base UI `Input` props, such as `aria-label` and `placeholder`. |
| `EditorLinkRemove` | Button props and `render`. Defaults to a trash icon. |
