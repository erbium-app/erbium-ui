---
title: "Editor"
description: "Unstyled Tiptap editor parts for a block document and its formatting controls."
---

Use the editor parts to compose a Tiptap editing surface and its controls. Use the [styled editor parts](/docs/editor/rich-text-editor) for Erbium's styles, or the [Block Editor](/docs/blocks/block-editor) for a ready-to-use registry block.

**Import:** `@erbium-ui/react/editor`

## Anatomy

Each component has its own namespace with Base UI's part names, such as `Root`, `Trigger`, `Portal`, `Positioner`, `Popup`, `List`, and `Item`.

```tsx
import {
  Editor,
  EditorBlockMenu,
  EditorLink,
  EditorSelectionPopover,
  EditorSlashMenu,
  EditorToolbar,
  editorCommands,
} from "@erbium-ui/react/editor";
import { createBlockEditorExtensions } from "@erbium-ui/react/editor/presets/block";
import { SelectionPopover } from "@erbium-ui/react/selection-popover";

const extensions = createBlockEditorExtensions();

<Editor.Root extensions={extensions} label="Document">
  <Editor.Content />

  <EditorSelectionPopover.Root>
    <SelectionPopover.View value="toolbar">
      <SelectionPopover.Portal>
        <SelectionPopover.Positioner side="top" sideOffset={8}>
          <SelectionPopover.Popup>
            <EditorToolbar.Root aria-label="Text formatting">
              <EditorToolbar.Button command={editorCommands.bold}>
                Bold
              </EditorToolbar.Button>
              <EditorLink.Root>
                <EditorLink.Trigger>Link</EditorLink.Trigger>
                <EditorLink.Portal>
                  <EditorLink.Positioner>
                    <EditorLink.Popup>
                      <EditorLink.Form>
                        <EditorLink.Input aria-label="URL" />
                        <button type="submit">Apply</button>
                        <EditorLink.Remove>Remove</EditorLink.Remove>
                      </EditorLink.Form>
                    </EditorLink.Popup>
                  </EditorLink.Positioner>
                </EditorLink.Portal>
              </EditorLink.Root>
            </EditorToolbar.Root>
          </SelectionPopover.Popup>
        </SelectionPopover.Positioner>
      </SelectionPopover.Portal>
    </SelectionPopover.View>
  </EditorSelectionPopover.Root>

  <EditorSlashMenu.Root items={items}>
    <EditorSlashMenu.Popup>
      <EditorSlashMenu.List aria-label="Insert block">
        {(item) => <EditorSlashMenu.Item key={item.label} value={item} />}
      </EditorSlashMenu.List>
    </EditorSlashMenu.Popup>
  </EditorSlashMenu.Root>

  <EditorBlockMenu.Handle>
    <EditorBlockMenu.Root>
      <EditorBlockMenu.Trigger aria-label="Block actions" />
      <EditorBlockMenu.Portal>
        <EditorBlockMenu.Positioner>
          <EditorBlockMenu.Popup>
            <EditorBlockMenu.Item command={editorCommands.duplicateBlock}>
              Duplicate
            </EditorBlockMenu.Item>
          </EditorBlockMenu.Popup>
        </EditorBlockMenu.Positioner>
      </EditorBlockMenu.Portal>
    </EditorBlockMenu.Root>
  </EditorBlockMenu.Handle>
</Editor.Root>;
```

## API

### Editor

| Part | Purpose |
| --- | --- |
| `Editor.Root` | Owns an instance when given `extensions` and a `label`. Pass `defaultValue` for the initial document or `readOnly` to disable editing. Pass `editor` instead to render a consumer-owned instance. `onDocumentChange(doc, eventDetails)` receives an immutable ProseMirror document, the originating transaction and any appended transactions. Renders a `div` with `data-readonly`, and accepts `render` and a `className` function of `{ readOnly }`. |
| `Editor.Content` | Mounts the editing surface. Render one per editor. |

### Commands

`insertEditorBlock(type)` returns a command for a built-in block key such as `"heading2"` or `"taskList"`. It uses the empty text block at the caret or inserts after the current top-level block. A trailing divider gets a following paragraph in the same undo step.

`turnIntoEditorBlock(type)` converts selected text blocks or a targeted container. Supported types are the insertion keys except `"horizontalRule"`. The command is disabled for unchanged or lossy conversions. A caret in a flat list targets one item. Selecting the list node targets the whole list.

Toolbar buttons, block menu items, and slash menu items run an `EditorCommand`. `editorCommands` holds the commands the block preset supports:

| Group | Commands |
| --- | --- |
| Marks | `bold`, `italic`, `underline`, `strike`, `code`, `highlight` |
| History | `undo`, `redo` |
| Blocks | `paragraph`, `heading1`, `heading2`, `heading3`, `bulletList`, `orderedList`, `taskList`, `blockquote`, `codeBlock`, `horizontalRule` |
| Block actions | `duplicateBlock`, `deleteBlock`, `moveBlockUp`, `moveBlockDown` |

Enable `createBlockEditorExtensions({ selectBlocks: true })` and set `selectBlocks` on the grip’s `EditorBlockMenu.Root` for whole-block selection. The styled Block Editor enables both. The insertion menu still targets a single block.

Select a block with the grip or Mod+Shift+Space. Shift+click another grip or use Shift+Up and Shift+Down to extend the range. With a block range active, Mod+Shift+Up and Mod+Shift+Down move it, Mod+D duplicates it, and Escape returns to the document. Copy and cut include rich HTML and Markdown. Mod means Command on macOS and Control elsewhere.

A command's `apply(chain, editor)` adds its change to a Tiptap chain, and its optional `isActive(editor)` drives pressed state. Parts run `apply` on `editor.can().chain()` to decide whether the command is available, so one function both checks and applies it. A command whose extension is missing, or that cannot apply at the selection, leaves its control disabled. Write your own command for anything else:

```tsx
import type { EditorCommand } from "@erbium-ui/react/editor";

const clearFormatting: EditorCommand = {
  apply: (chain) => chain.unsetAllMarks().clearNodes(),
};
```

Outside a part, `canRunEditorCommand(editor, command)` checks a command and `runEditorCommand(editor, command)` runs it in one undoable change.

### EditorToolbar and EditorSelectionPopover

| Part | Purpose |
| --- | --- |
| `EditorToolbar.Root`, `.Group`, `.Separator` | Base UI Toolbar parts for a static toolbar. |
| `EditorToolbar.Button` | A Base UI toolbar button that runs its `command`. Disabled while the command cannot run, and pressed while it is active, with `aria-pressed` and `data-pressed`. A pointer press returns focus to the text; a keyboard press keeps it in the toolbar. |
| `EditorSelectionPopover.Root` | A [Selection Popover](/docs/react/selection-popover) root bound to the editor’s selection: text with content outside code blocks, a selected node, or a caret inside a link. A selection opens once the pointer is released in the focused editor. A view other than the default marks the held text with `data-selection-held`. Compose its views with the `SelectionPopover` parts. `useEditorSelectionSource(editor)` returns the same source for a root of your own. |
| `useEditorSelectionTarget()` | Inside `EditorSelectionPopover.Root`, returns the held `{ selection, anchor, getSelection }` for a [comment draft](/docs/editor/editor-selection-popover#comments). Returns `null` for a caret, a deleted range, or no hold. `selection` is a ProseMirror selection updated through edits. `getSelection()` reads the latest selection for that hold and returns `null` after release, including when a new draft opens. For a custom root, `useEditorSelectionSource(editor).getTarget()` reads the same snapshot. |
| `createEditorSelectionAnchor(editor, readSelection?)` | Creates a virtual anchor for a mounted editor. The optional callback returns a current ProseMirror selection or `null`. Omit it to follow the live selection. Stale selections from a previous document return no rectangles. Recreate the anchor when switching threads or when edits move the range. |
| `EditorSelectionPopover.Preview` | Renders inline children at the selection end through a ProseMirror widget. Changing the children updates the preview without editing the document. Unmount to discard. While a panel is open, its block anchor follows the editor selection even when generation moves the caret into a new block. |

### EditorLink

| Part | Purpose |
| --- | --- |
| `EditorLink.Root` | A Base UI popover for the selected text, or the whole link around a caret. Opening captures the target, maps it across document changes, and closes when its text is removed. Apply, Remove, and Escape return focus to the text. |
| `EditorLink.Trigger` | Toolbar button that opens the form. Enabled for a text selection or a caret in a link, and pressed inside a link. |
| `EditorLink.Portal` | Inside a selection popover it portals into the popover’s popup, so the popover keeps its selection while the form has focus. |
| `EditorLink.Positioner` | Places the popup below the trigger, aligned to its start. |
| `EditorLink.Popup` | Holds the form. Focus starts in the URL field. |
| `EditorLink.Form` | Applies the URL on submit in one undoable change. A bare host such as `erbium.dev` gets `https://`. An unsupported URL keeps the form open and sets `data-invalid`. |
| `EditorLink.Input` | Base UI Input for the URL, prefilled with the existing link. |
| `EditorLink.Remove` | Removes the link and keeps its text. Renders only when the target contains a link. |

### EditorSlashMenu

| Part | Purpose |
| --- | --- |
| `EditorSlashMenu.Root` | Opens on `/` through Tiptap Suggestion. Items provide a `command`, a `label`, and optional `keywords`, and items whose command cannot run are left out. The editor keeps focus: Arrow keys move, Enter inserts, and Escape dismisses. A new `items` array does not reset an open menu. |
| `EditorSlashMenu.Popup` | Rendered at the slash while the menu is open. |
| `EditorSlashMenu.List` | The listbox. Its children function receives each matching item and its index. |
| `EditorSlashMenu.Item` | An option for `value`, showing its label by default. Pass `index` from the List's children function when `value` is not the item object itself. The highlighted option has `aria-selected` and `data-highlighted`. |

### EditorSuggestionMenu

Mount one suggestion menu inside `Editor.Root`. For a page with the standard slash catalog, use `EditorSlashMenu` instead. For a prompt, combine both triggers in one menu so the editable element retains focus.

```tsx
import { EditorSuggestionMenu as Menu } from "@erbium-ui/react/editor";

<Menu.Root
  scopeKey="workspace-1/chat-2"
  sources={{
    "@": { items: [{ id: "design", label: "Design", text: "@Design " }] },
    "/": { items: [{ id: "summary", label: "Summarize", text: "Summarize " }] },
  }}
>
  <Menu.Popup>
    <Menu.List aria-label="Prompt suggestions" />
    <Menu.Status>
      {(status) => (status === "ready" ? null : status)}
    </Menu.Status>
  </Menu.Popup>
</Menu.Root>;
```

Local `items` match labels and optional `keywords` with Base UI filtering. For remote results supply `load({ query, scopeKey, signal })` instead. Return matching rows in display order and pass the signal to the request. Change `scopeKey` whenever the chat, project, provider or access permissions change. Enable `allowSpaces` per source for multiword queries.

Give each row a stable unique `id`, a `label`, optional `disabled` and one behavior. Use `text` for literal insertion, `command` for a synchronous editor transaction or `action` for an explicit host operation. An action returns a boolean or a promise of one. Returning true consumes the trigger if it is still current. The host owns authorization and cancellation of external work.

`List` renders labels by default. Its render function receives the item and index for custom `Menu.Item` rows. `Status` reports `loading`, `ready`, `empty`, `pending` or `error`. The registry’s styled `EditorSuggestionMenu` takes `scopeKey`, `sources`, an accessible `label` and an optional row content function.

Inside the Root of either menu, `useEditorSuggestionQuery()` returns what was typed after the trigger, to highlight it in the rows.

### EditorBlockMenu

| Part | Purpose |
| --- | --- |
| `EditorBlockMenu.Handle` | Tiptap’s native drag handle at the leading edge of the hovered top-level block, centered on its first line. Drag it to reorder blocks. |
| `EditorBlockMenu.Root` | Base UI menu root inside the handle. Opening selects the hovered block and holds the handle in place until the menu closes. Wrap it in `Menu.FilterProvider` and add `Menu.Input` and `Menu.List` to filter the actions. |
| `EditorBlockMenu.Trigger` | The grip. A click opens the menu, and the same press can start a native drag. |
| `EditorBlockMenu.Portal`, `.Positioner`, `.Popup` | Base UI Menu parts for the menu's popup. |
| `EditorBlockMenu.Item` | Base UI menu item that runs its `command` on the targeted top-level block, such as `editorCommands.duplicateBlock`. Disabled while the command cannot run. Outside a handle, it targets the block containing the selection. |

### EditorTableOfContents

| Part | Purpose |
| --- | --- |
| `EditorTableOfContents.Root` | A [Table of Contents](/docs/react/table-of-contents) root bound to the editor's headings. Compose its views with the `TableOfContents` parts, using `Trigger` because these headings have no URL. `useEditorHeadingsSource(editor)` returns the same source for a root of your own. |

The source reads the document and never writes to it. An entry keeps its ID while its heading is edited, and going to one places the caret there.

### Markdown clipboard

The block and composer presets parse Markdown from plain-text paste. Rich HTML paste follows ProseMirror’s native path. Use plain paste to keep Markdown syntax literal. Copying a selection supplies Markdown to plain-text applications and keeps rich HTML for compatible editors.

Use `readBlockDocument(json)` from `@erbium-ui/react/editor/schema` on the server to rebuild the default block document and check its structure. It throws for invalid content. The host still validates versions, sizes, supported attributes, links and permissions.

Both presets support headings 1–3, paragraphs, hard breaks, inline marks, links, lists, tasks, blockquotes, dividers and fenced code. Images have no corresponding node. Keep the original JSON for storage. For model input, import `serializeMarkdown` from `@erbium-ui/react/editor/markdown` and call it with `editor.getJSON()` on submit.

Both presets accept `clipboard.onFiles(files, { editor, origin })`. Return true synchronously to claim a file batch from paste or drop. Mixed text still follows normal editing rules. The host handles validation and uploads. Both presets use the Markdown renderers from their extra extensions on copy. For a different export policy, override `clipboard.serialize` with a custom serializer. Use `createMarkdownSerializer([extension])` for standalone exports. Keep private reference IDs out of clipboard HTML and Markdown.

### Page blocks

Toggles, callouts and tables are opt-in, so prompts and plain documents stay small. Add them from `@erbium-ui/react/editor/blocks`:

```tsx
import { createPageBlocks } from "@erbium-ui/react/editor/blocks";
import { createBlockEditorExtensions } from "@erbium-ui/react/editor/presets/block";

const extensions = createBlockEditorExtensions({
  extensions: createPageBlocks({ callout: Callout }),
});
```

Insert them with `insertEditorBlock("toggle")`, `"callout"` or `"table"`. `turnIntoEditorBlock` takes the first two, and the first selected line becomes the title of a toggle. Backspace at the start of a callout or a toggle's title unwraps it. `editorTableCommands` adds and removes rows and columns around the caret and runs only inside a table. `useEditorCommand(command)` tells a part of your own whether a command is `active` and `enabled`.

`callout` frames a callout's blocks. It receives `tone`, `setTone`, `readOnly` and `children`, which it renders once. The tones are `note`, `info`, `success`, `warning` and `error`. Pass `toggleLabel` to name the button that opens a toggle.

`pageBlocks` is the same list without a frame. Pass it wherever no editor is drawn: `readBlockDocument(json, pageBlocks)` checks a page on the server, and `createMarkdownSerializer(pageBlocks)` exports one, with callouts as GitHub alerts and toggles as `<details>`. Pasted Markdown does not create these blocks yet.

### Inline references

Opt in to inline references for prompts that mention attached images, earlier chat media or other host resources. Pass `createEditorReferenceExtensions()` from `@erbium-ui/react/editor/reference` to the composer preset's `extensions`. The page schema and the default composer stay unchanged.

```tsx
import { EditorSuggestionMenu as Menu } from "@erbium-ui/react/editor";
import { createComposerExtensions } from "@erbium-ui/react/editor/presets/composer";
import {
  createEditorReferenceExtensions,
  editorReferenceItem,
} from "@erbium-ui/react/editor/reference";

const extensions = createComposerExtensions({
  extensions: createEditorReferenceExtensions(),
});

<Menu.Root
  scopeKey="chat-3"
  sources={{
    "@": {
      allowSpaces: true,
      items: permitted.map((reference) => editorReferenceItem(reference)),
    },
  }}
>
  …
</Menu.Root>;
```

A reference is an atomic inline node storing `{ scope, id, kind, label }`. Scope and ID are its identity; the label is a readable fallback for copy and missing resources. Keep bytes, signed URLs, upload progress and callbacks in the host. Nothing parses a reference from HTML or Markdown, so paste and drop produce plain text. Copy writes `@Label` only.

| Helper | Purpose |
| --- | --- |
| `editorReferenceItem(reference, options?)` | An `@` suggestion row that inserts the reference and a space as its own Undo step. Offer only permitted resources. Pass a `label` such as “Image 1, earlier in chat” to tell same-named sources apart. |
| `insertEditorReference(reference)` | The insertion command behind each row. |
| `attachEditorReference(reference)`, `attachEditorReferences(references)` | Insert references at the caret, or at the end of the draft, as one Undo step. A resource already in the draft is skipped. |
| `detachEditorReference(reference)` | Remove every mention of a resource as one Undo step. Undo restores all of them in place. Other resources, even with the same label, stay. |
| `readEditorAttachments(doc)`, `readEditorReferences(doc)` | Read the distinct resources, or every mention, in reading order from a live document or its JSON. |
| `restoreEditorReferences(json, accept)` | Validate stored or received JSON before loading it. Rejected or malformed references become text. |
| `projectEditorReferences(json)` | Project a captured draft into Markdown text parts and reference keys, with a deduplicated manifest. |
| `editorReferenceKey(reference)` | A string equal for two references exactly when they name the same resource. |

A draft's attachments are the references in its text, so removal shares the editor's single Undo history. When the host revokes access, leave the document alone and resolve the reference as unavailable. On removal, retain the host resource while Undo can restore it, and re-check access when it does.

To draw references with React, pass `createEditorReferenceView(Mention)` from `@erbium-ui/react/editor` to `createEditorReferenceExtensions`. `Mention` receives `reference` (or `null` when stored attributes are invalid), `editable`, `selected` and `remove`, which removes that mention alone as one Undo step. Render a `button` to make it activatable. Pressing it keeps focus and the selection in the text. Enter on a selected reference activates its first button, or the one you mark `data-editor-activate`. If the preview is unavailable, Enter still leaves the prompt unsent. Keep editable mentions out of the Tab order with `tabIndex={-1}`, since the caret moves past them. The registry's [Reference Preview](/docs/editor/reference-preview) provides styled mentions with previews.

Projection throws on malformed references or conflicting kinds for the same scope and ID. Keep the draft for repair if projection fails. Before sending, resolve every manifest entry to an authorized input. Send nothing if one fails. A route that carries only text must reject a projection with references.

```ts
const { parts, references } = projectEditorReferences(snapshot);
// parts: [{ type: "text", text: "Use " }, { type: "reference", key: "r1" }, …]
// references: [{ key: "r1", scope, id, kind, label }, …] in first-mention order
```

### Preset and instance

Use the composer preset for a multiline Markdown prompt with its own undo history. Pass extra Tiptap extensions in `extensions` or as an array. With `onSubmit`, plain Enter requests submission after suggestions handle the key. Shift+Enter stays available for line breaks. Without the callback, Enter retains its editing behavior.

```tsx
import { Editor } from "@erbium-ui/react/editor";
import { createComposerExtensions } from "@erbium-ui/react/editor/presets/composer";

const extensions = createComposerExtensions({
  onSubmit(editor) {
    editor.view.dom.closest("form")?.requestSubmit();
  },
});

<Editor.Root extensions={extensions} label="Message">
  <Editor.Content />
</Editor.Root>;
```

The block preset enables Tiptap Link with clicks kept in the editor. The link trigger is disabled in read-only mode and in external editors without the Link extension.

Pass a `codeBlock` component to `createBlockEditorExtensions` to frame the native code editor. Its `EditorCodeBlockProps` provide `code`, `language`, `readOnly`, `setLanguage` and the editable `children`. Render the children once and set `contentEditable={false}` on the controls. Omitting the frame keeps the native Tiptap code block.

The block preset draws each to-do item with a Base UI checkbox beside its content. Pass `taskCheckbox` to `createBlockEditorExtensions` to supply a styled checkbox that accepts Base UI Checkbox root props. The document JSON and HTML match Tiptap's TaskItem.

Inside Root, `useEditorSelectionText()` returns the selected text or an empty string at a caret. Capture it when the user requests a quote.

Root shares the editor instance with its parts. Inside Root, `useEditorInstance()` returns that instance or `null` while it initializes. Tiptap still owns the document and selection; controls subscribe to the editor state they read. For external instances, configure the editable element's accessible name and read-only state when creating the editor. The owner remains responsible for destroying it.
