---
title: "Table of Contents"
description: "An outline of the editor's headings that follows the document as it changes."
---

List an editor's headings beside the document. It uses the [Table of Contents](/docs/components/table-of-contents) parts, so it can be a list of rows or a rail of ticks.

## Usage

```tsx
import {
  TableOfContents,
  TableOfContentsItem,
  TableOfContentsList,
  TableOfContentsTrigger,
} from "@erbium/ui/components/table-of-contents";
import { Editor, EditorContent } from "@erbium/ui/editor/editor";
import { EditorTableOfContents } from "@erbium/ui/editor/editor-table-of-contents";

<Editor extensions={extensions} label="Notes">
  <EditorContent />
  <EditorTableOfContents>
    <TableOfContents aria-label="Headings">
      <TableOfContentsList>
        {(entry) => (
          <TableOfContentsItem key={entry.id} entry={entry}>
            <TableOfContentsTrigger />
          </TableOfContentsItem>
        )}
      </TableOfContentsList>
    </TableOfContents>
  </EditorTableOfContents>
</Editor>;
```

Place `EditorTableOfContents` anywhere inside `Editor`. Use `TableOfContentsTrigger` rather than a link, because headings in an editor have no URL.

## Behavior

- Entries follow the document. Editing a heading or changing its level keeps its entry, and an empty heading has none.
- Choosing an entry places the caret in its heading and scrolls to it. A read-only editor only scrolls.
- Nothing is written to the document: no heading IDs, and no steps in the undo history. It does not need Tiptap's Table of Contents extension.

## API

| Part | Props |
| --- | --- |
| `EditorTableOfContents` | The [Table of Contents](/docs/react/table-of-contents#api) root props except `source`: `activeId` and `onActiveIdChange`. |

To build the root yourself, or to place it outside `Editor`, pass `useEditorHeadingsSource(editor)` from `@erbium-ui/react/editor` to `TableOfContentsRoot`.
