# Erbium editor TODO

The editor ships the block preset with paragraphs, headings, quotes, code blocks, dividers, and bulleted, numbered, and nested task lists; a selection toolbar with marks and link editing; slash insertion; and top-level block dragging with duplicate, delete, move up, and move down. This file records how the editor is built and what remains.

## Decisions

- Publish the headless editor in `@erbium-ui/react` and ship styled parts and the Block Editor through the Erbium registry.
- Support a managed editor created by `Editor.Root` and an existing Tiptap instance passed as `editor`. Only the creator destroys the instance. Controls whose extension is missing from an external instance stay usable and disabled.
- Keep Tiptap the source of truth for the document and selection. Prefer native Tiptap extensions and lifecycle hooks. Tiptap positions the drag handle and the slash popup. Selection popovers use `@erbium-ui/react/selection-popover`, the same primitive the rest of the app uses for actions on selected text: Base UI positions each view, and the editor supplies a selection source. Base UI owns controls that take focus (toolbars, menus, popovers).
- Markdown is the stored format for viewing and editing. The schema is exactly the Markdown dialect, and block types are typed objects, never strings. The migration from Tiptap JSON is planned in [Markdown-first block model](#markdown-first-block-model). First-release scope and the stable-ID contract are open.
- Use public, free Tiptap packages only, pinned to one release across the catalog, the React peers, and the registry dependency list. The workspace pins `3.35.2`.

## How the editor is built

### React package

- **Namespaces follow Base UI.** Each component is a namespace of parts named like Base UI's: `Editor`, `EditorToolbar`, `EditorSelectionPopover`, `EditorLink`, `EditorSlashMenu`, and `EditorBlockMenu`. A part that adds editor behavior renders its Base UI part (`EditorToolbar.Button` renders `Toolbar.Button`). A Base UI part the editor does not change is re-exported as is, as `EditorToolbar.Root` and `EditorBlockMenu.Portal` are. Props, state `className`, `render`, `data-*` state, and `onValueChange(value, eventDetails)` follow Base UI. Types are exported flat, such as `EditorToolbarButtonProps`.
- **Commands.** Every control that changes the document runs an `EditorCommand`: `apply(chain, editor)` adds the change to a Tiptap chain, and an optional `isActive(editor)` drives pressed state. Parts run `apply` on `editor.can().chain()` to decide availability, so one function both checks and applies a command. `editorCommands` in `core.ts` holds the preset's marks, block types, and block actions. `EditorToolbar.Button`, `EditorBlockMenu.Item`, and slash items take a `command`; `useEditorCommand` gives a part its active and enabled state. Add a new command to `editorCommands` when the preset supports it, and let apps write their own for anything else.
- **Files.** One directory per namespace. Pure document logic goes in `core.ts`, Base UI composition in `parts.tsx`, and tests beside them. Feature state that only one interaction needs stays in that feature, such as the link form's target.

```text
packages/react/src/editor/
  index.ts                     # Namespaces, commands, hooks, and public types
  core.ts                      # EditorCommand, editorCommands, and the run helpers
  parts.tsx                    # Editor.Root and Editor.Content
  context.ts                   # Editor instance context
  use-editor-command.ts        # Active and enabled state for a command
  schema/block.ts              # The block document's shape, without editing behavior
  presets/block.ts             # Schema plus history, drop cursor, and drawn task items
  toolbar/parts.tsx            # EditorToolbar.Button
  selection-popover/           # core.ts: which selections count. source.ts: editor selection source and held decoration. parts.tsx: Root bound to the editor
  link/                        # core.ts: capture, map, apply, remove. parts.tsx: popover form
  slash-menu/                  # plugin.ts: Suggestion plugin. parts.tsx: popup, list, item
  table-of-contents/           # source.ts: the document's headings as a table of contents source. parts.tsx: Root bound to the editor
  block-menu/                  # core.ts: block actions. parts.tsx: handle, menu, item
  task-item/view.tsx           # React node view with a Base UI checkbox
```

### Registry

- Styled parts live in `packages/ui/src/editor/`, one registry item per file. They add classes and `data-slot` only.
- Use Erbium components wherever the editor adds no behavior: `Toolbar`, `ToolbarGroup`, and `ToolbarSeparator` for static toolbars, `MenuContent` for block menus, `Button`, `Tooltip`, and `Checkbox`. Where an editor part renders the Base UI part itself, style it with shared class names from `classes/` (`classes/editor.ts`, `classes/popover.ts`, `classes/menu.ts`) instead of copying strings.
- `EditorContent` sets the document in `.typeset`. `styles/editor.css` adds only editor rules: the flow, focus ring, task items, drop cursor, node selections, and a selection held by a panel (`data-selection-held`). Floating controls rendered beside the document set `data-not-typeset`.
- `blocks/block-editor.tsx` composes the default recipe; `packages/showcase` holds one example per page.

### Verification

Cover behavior with tests in `packages/react` and run `vp run react:test`, targeted `vp check`, and `vp run react:build`. Run `vp run registry:check` after staging generated output. Test both managed and external editors, read-only state, teardown, selection and focus, undo, and Markdown round trips where they apply. The user reviews visual and pointer behavior.

## Markdown-first block model

The editor stores Markdown, renders blocks as plain DOM, and treats block types as typed objects that slash insertion, the toolbar, and the block menu all share. No backward compatibility is kept: the JSON value API, StarterKit, the block preset, and the React task item view are removed. Each step below is one commit with no visible change until the last.

### Measurements

A 58 KB document of 1,600 top-level blocks (headings, lists, tasks, quotes, code, rules), with Tiptap `3.35.2` and `@tiptap/markdown` `3.35.2`:

| Operation                                     | Time                   |
| --------------------------------------------- | ---------------------- |
| `marked` lexer alone                          | 7.4 ms, linear         |
| `markdown-it`                                 | 5.9 ms, linear         |
| `mdast` / micromark                           | 66 ms                  |
| Tiptap Markdown parse with StarterKit         | 13 ms                  |
| The same with Tiptap's TaskList               | 103 ms, quadratic      |
| Tiptap tokens to JSON                         | 2 ms                   |
| `editor.getMarkdown()` per change             | 9.7 ms                 |
| The same output cached per top-level block    | 0.1 ms, byte-identical |
| `@pierre/words` Markdown to HTML (the viewer) | ~1 ms                  |

- `marked` is fast; Tiptap's per-extension tokenizers are not. TaskList adds a tokenizer for GFM tasks that `marked` already reads (`task`, `checked`), and it makes parsing 8× slower. `@tiptap/markdown` also registers tokenizers on the global `marked` instance.
- Serializing the whole document per keystroke spends most of a frame. ProseMirror nodes are immutable and shared between versions, so a `WeakMap` per top-level block makes it effectively free with identical output.
- The design system's viewer renders the same Markdown about 100× faster than mounting ProseMirror.

### Principles

- **Markdown is the value.** `Editor.Root` takes `value` / `defaultValue` as a string and calls `onValueChange(markdown, eventDetails)`. JSON never leaves the editor.
- **The schema is the dialect.** Every block and mark declares how it reads from and writes to Markdown. Anything without a Markdown form cannot exist.
- **Markdown is only touched at the boundaries.** Parsing happens on load and when the value changes from outside; serializing happens per changed block. Editing and block conversion work on ProseMirror nodes and never re-parse.
- **Blocks render as plain DOM.** ProseMirror `toDOM` specs build DOM directly. Interactive pieces use one delegated handler for the whole editor, not a React node view per block. React node views are opt-in for custom blocks that need React state.
- **One markup for editor and viewer.** Both produce the same structure and classes from `classes/*`, so a document looks the same read-only or being edited.

### 1. Markdown codec and block registry

- [ ] **Deliverable.** `defineEditorBlock` and an explicit schema built from block definitions, replacing StarterKit, plus our own Markdown codec on a private `Marked` instance with GFM. Do not use `@tiptap/markdown`.
- **Block definitions.** A block is a typed object: a `name` (the only string, as ProseMirror requires one), a content kind, typed `attributes`, `markdown`, and `dom`. `.with(attributes)` makes a variant, such as the heading levels, and `.extend()` overrides parts, such as the UI's `classNames` or a React `view`. Built-in blocks reuse Tiptap's nodes for keyboard, input rules, and list keymaps; their Markdown and rendering come from the definitions. `Editor.Root blocks` takes the registered instances, and the editor keeps them so values compare by identity, as Base UI's `Menu.RadioItem` does with `===`.

  ```ts
  const Callout = defineEditorBlock({
    name: "callout",
    content: "blocks",
    attributes: { tone: "note" as CalloutTone },
    markdown: {
      parse: { token: "blockquote", match: isAlert, attributes: alertTone }, // "> [!NOTE]"
      serialize: (node, write) =>
        `> [!${node.attrs.tone.toUpperCase()}]\n${write.quoted(node.content)}`,
    },
    dom: { root: "aside", parts: ["title", "content"] }, // data-slot per part
  });
  ```

- **Content kinds.** `inline` (paragraph, heading, list items), `code` (code block: plain text, no marks), `blocks` (quote now, callout later), and `none` (divider, image, embeds).
- **Parsing.** Map each token type straight to a builder that creates ProseMirror nodes, with no JSON in between. Built-in blocks use the parser's own GFM tokens and register no tokenizers. A custom tokenizer must provide an anchored `start`.
- **Serializing.** Each block definition writes its own Markdown, so tight lists and fences come out right. Top-level blocks are joined with blank lines.
- **Tests.** A round-trip fixture suite: parsing then serializing returns normalized Markdown. Run the same fixtures through `@pierre/words` so the editor and viewer parsers cannot drift apart.

### 2. Markdown as the value

- [ ] **Deliverable.** `value`, `defaultValue`, and `onValueChange` carry Markdown strings.
- **React.** Cache serialized Markdown per top-level block by node identity. Remember the last emitted string so passing it back costs nothing. For a value changed from outside, parse it and replace only the top-level blocks whose Markdown differs, keeping the selection and undo history, so streamed or AI edits stay cheap.
- **Migration.** Move showcases, docs, and fixtures from JSON to Markdown, and remove the JSON value API.
- **Tests.** Typing emits Markdown without re-serializing unchanged blocks, a controlled round trip does not reset the selection, and an external change to one block keeps the caret in another.

### 3. Plain-DOM block rendering

- [ ] **Deliverable.** Task items and code blocks render as `toDOM` specs with delegated interactions and the design system's markup.
- **Task items.** A static element styled with `classes/checkbox`, as the viewer already draws tasks, and one delegated click handler that toggles `checked`. Remove `TaskItemView` and the `taskCheckbox` option.
- **Code blocks.** The editor's code block uses the design system's `CodeBlock` markup: the code panel surface, a header with the language icon and label, a copy button, and `pre > code` as the editable content. Move the `<pre>` classes and the token styling (`CodeBlockToken`'s `--hls-*` variables) into `classes/code-block.ts` so the static `CodeBlock`, the viewer, and the editor share them. Highlight with decorations from an injected `highlight(code, language)`, cached per code-block node, so only edited blocks re-highlight and the React package never depends on the highlighter. Copy and the language picker use delegated handlers; one shared Base UI menu anchors to the label clicked.
- **Styling.** The React package renders unstyled DOM with a `data-slot` per part. The UI passes a `classNames` map per part from the same `classes/*` modules the viewer's markup uses.
- **Tests.** Toggling a task is one undoable change, read-only documents block toggling, code highlighting updates only the edited block, and copy and language changes work from the keyboard.

### 4. Commands that act on a transaction

- [ ] **Deliverable.** A command applies its change to a transaction and returns whether it applied, as `applyBlockAction` already does. Availability applies it to a throwaway transaction, so multi-step commands cannot report false negatives as chain dry runs do. Composition passes the same transaction, so the slash menu removes its typed text and runs a command as one undo step. `isActive` stays separate.
- **Migration.** Move marks and duplicate, move, and delete to the new shape. Remove chain-based `apply` and the `unavailable(chain)` workaround. Remove the block-type and `horizontalRule` entries from `editorCommands`; block types replace them.

### 5. Shared toolbar popup behavior

- [ ] **Deliverable.** `EditorToolbar.Menu`, `EditorToolbar.MenuTrigger`, and `EditorToolbar.MenuPortal`: keep the text selection on trigger press, portal into the selection popover's popup, and return focus to the text on Escape, trigger press, or choosing an item. Move `EditorLink` onto the shared behavior; its tests prove nothing changed.

### 6. Turn into, the slash menu, and read-only rendering

- [ ] **Deliverable.** Change block types from the selection toolbar and the block menu, and insert them from the slash menu, all from one typed list.
- **Conversion core.** Server-safe and typed by the registered blocks: `getBlockType(state)` returns the selected blocks' type or `null` when they differ, `setBlockType(state, type)` converts, and `insertBlock(state, type)` inserts. Conversion goes through lines of inline content: `inline` blocks give their text with marks, `code` splits on newlines and joins lines with `\n` without marks, `blocks` wraps the lifted paragraphs, and `none` only replaces an empty block. Conversion changes only the blocks the selection covers, so a caret in one list item converts that item and splits the list; neighbouring items of one list type join. The block menu selects the whole hovered top-level block, so the grip converts the whole block. The quote stays Tiptap's container. A conversion is one transaction whose cost depends on the selection, not the document.
- **React parts.** `EditorBlockType.Group` (`Menu.RadioGroup`; `value` and `onValueChange` bound to the current type and the conversion), `EditorBlockType.Item` (`Menu.RadioItem`, `value={type}`, disabled when the conversion cannot apply), `EditorBlockType.ItemIndicator`, and `EditorBlockType.Value` (`children: (value) => ReactNode`, like `Select.Value`). They work inside any Base UI menu. `useEditorBlockType()` returns `{ value, setValue, canSet }` for custom UIs. The slash menu takes block types as `items` with `{(item) => <EditorSlashMenu.Item value={item} />}`: it sets the type on an empty line and inserts a block otherwise.
- **Registry.** `ui/src/editor/blocks.ts` exports the styled block instances every surface uses. One list holds `{ value, label, icon, keywords }` and feeds the slash menu, the toolbar's current-type trigger (`EditorBlockTypeValue` on `EditorToolbarMenuTrigger`), and a **Turn into** submenu (`MenuSub`) in the block menu above duplicate, move, and delete. Add Hugeicons glyphs: text, heading 1 to 3, bulleted list, numbered list, check list, quote, code block, and repeat.
- **Read-only rendering.** A read-only Block Editor renders with `@pierre/words` and the shared markup instead of mounting ProseMirror.
- **Tests.** Every pair of built-in types converts; a caret in one list item converts only that item; the grip converts the hovered block; mixed selections report `null`; unavailable conversions leave the document intact; one undo restores the blocks.

### Open decisions

- [ ] **Marks Markdown cannot express.** Underline has no Markdown and `==highlight==` is non-standard. Recommended: drop underline and write highlight as `<mark>`, which the viewer keeps through its HTML allowlist. Alternative: also keep `<u>` for underline.
- [ ] **Custom block syntax.** Callouts use GitHub alerts (`> [!NOTE]`), which the viewer already renders as `Alert`. For other custom blocks, directives (`:::name{key=value}`) read better but `@pierre/words` shows them as raw text; HTML elements (`<erbium-name key="value">` with Markdown inside) render in the viewer through its component mapping today. Recommended: HTML elements.
- [ ] **Read-only rendering.** Recommended: render read-only documents with `@pierre/words`, keeping parity with the editor through the shared fixtures.

## Remaining briefs

Start with **empty-document guidance and gutter insertion**. History can ship independently. Additional formatting waits for the open decision on marks Markdown cannot express. **Turn into** is step 6 of the [Markdown-first block model](#markdown-first-block-model). Finish the block-target contract before **nested reordering**. Ship tables and images as separate changes. Each brief is done when its tests pass, the docs are updated, and it is committed as its own slice.

### 1. Empty-document guidance and gutter insertion

- [ ] **Deliverable.** Show an empty-document hint and a gutter add button beside the block grip. At an empty block, open insertion there. At a populated block, insert an empty paragraph after it and open insertion there.
- **React.** Configure the public Placeholder extension in the block preset and keep placeholder text out of the stored Markdown. Put the gutter action in `block-menu/` and reuse `slash-menu/` for the menu. Check that the boundary accepts a paragraph. If the trigger inserts a temporary slash, track its range, replace it on selection, and remove it on cancellation. Escape after a typed slash keeps the text.
- **Registry.** Draw the hint from the placeholder decoration in `styles/editor.css` and compose the add button beside the grip. Add a keyboard entry for the same action in the selection-based menu.
- **Tests.** The hint is absent once typing starts and in read-only. Adding after a heading or list keeps that whole block. Keyboard choice, Escape, outside click, and undo leave the document correct. [Notion-like slash trigger](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/slash-command-trigger-button/use-slash-command-trigger.ts)

### 2. History buttons

- [ ] **Deliverable.** Undo and Redo in the Block Editor header.
- **React.** Add `undo` and `redo` to `editorCommands` with no `isActive`, so `EditorToolbar.Button` shows no pressed state. The preset already includes UndoRedo; an editor without it leaves the buttons disabled.
- **Registry.** Compose `EditorToolbarButton`s in a `Toolbar` with labels and tooltips.
- **Tests.** Buttons are disabled with empty history, undo a slash insertion or block move, redo it, and disable Redo after a new edit. Separate editors keep separate histories. [Simple Editor undo/redo hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/undo-redo-button/use-undo-redo.ts)

### 3. Additional formatting

- [ ] **Deliverable.** Alignment, colors, and script marks as separate groups, limited to what the Markdown dialect can store (see the open decision on marks): public TextAlign for paragraphs and headings, TextStyle and Color for text, Highlight with explicit colors, and Subscript and Superscript. Evaluate Typography separately, because its input rules change typed text.
- **React.** Register the extensions in `schema/block.ts` and add commands to `editorCommands`, including ones that clear a color or alignment. A control that needs more than pressed and enabled state, such as a color picker, gets its own namespace directory. Keep the default highlight mark readable in saved documents.
- **Registry.** Use Base UI menus or popovers for grouped controls, with palette choices, accessible color names, and direction-aware alignment labels. Popups inside the selection toolbar portal into its popup through `useSelectionPopoverPopupElement()` so the selection stays.
- **Tests.** Mixed selections report accurate state, choosing and clearing are undoable, inline code rejects incompatible marks, and the attributes survive Markdown round trips. [Simple Editor alignment hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/text-align-button/use-text-align.ts) · [Simple Editor highlight hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/color-highlight-button/use-color-highlight.ts)

### 4. Tables

- [ ] **Deliverable.** `/table` inserts a small table with a header row, with commands to insert and delete rows and columns and delete the table.
- **React.** Add public TableKit to the schema and wrap `insertTable` and the table commands as `EditorCommand`s. The slash menu already removes the trigger in the same change; test that at the table boundary, where the inserted structure moves the selection.
- **Registry.** Style cells and a scroll container in `styles/editor.css`, and compose a contextual Base UI menu with a keyboard trigger. Merging, resizing, and custom cell views are separate follow-ups.
- **Tests.** Insertion undoes as one change, Tab moves between cells, row and column commands follow the cell selection, and the table round-trips through GFM Markdown and renders read-only. [Tiptap TableKit](https://tiptap.dev/docs/editor/extensions/functionality/table-kit)

### 5. Images

- [ ] **Deliverable.** An Image slash item that opens a URL and alt-text form and inserts a block image with the public Image extension.
- **React.** Add an `image/` namespace like `link/`: `core.ts` keeps the pending insertion position and validates HTTP(S) URLs, and `parts.tsx` builds the form on Base UI Popover with the same focus handling as `EditorLink`. Cancelling inserts nothing and leaves no trigger text.
- **Registry.** Style the form, preview, and image block. The app owns uploads and storage; define that adapter before adding file picker, paste, or drop uploads.
- **Tests.** Valid URLs insert at the chosen position with the alt text, invalid URLs keep the form open, Escape returns focus to the editor, undo removes the image, and Markdown (`![alt](url)`) and read-only rendering keep its attributes. [Tiptap Image](https://tiptap.dev/docs/editor/extensions/nodes/image)

### 6. Nested reordering

- [ ] **Deliverable.** Move items within bulleted, numbered, and task lists through Tiptap's native nested drag handling, keeping top-level dragging and keyboard actions.
- **React.** Check the React Drag Handle's `nested` options in `block-menu/`. Restrict targets to supported item containers, keep the native drop transaction, and keep nested targets separate from top-level block-action targets. Use the same target contract for keyboard moves.
- **Registry.** Place the nested grip at the logical leading edge, outside task checkbox hit areas.
- **Tests.** Reordering keeps descendants and task state, undoes in one step, and rejects drops the schema cannot accept. The selection after a drop is correct. [Tiptap React Drag Handle](https://tiptap.dev/docs/editor/extensions/functionality/drag-handle-react)

### 7. Selection panels

- [ ] **Deliverable.** An Ask AI panel in the editor that opens from the selection toolbar, from ⌘J at a caret, and from `/ai`, and follows the reply as it streams. The same panel pattern quotes a selection into the chat composer and accepts or rejects an edit an agent proposes.
- **React.** The panel is a `SelectionPopover.View` opened with `setView`. A caret opens it at the caret's block, which needs a source that counts a collapsed selection while the panel is open. While a reply streams, anchor the panel to the inserted node's element, so Base UI follows its growth. Proposed edits need a range source: `createSelectionStore` plus anchors from the mapped range, with no pointer rules. Keep transport and the model call in the app.
- **Registry.** `SelectionPopoverPanel` with a prompt field and a command list, as wide as the block. On touch screens, consider placing the toolbar below the selection, where the native selection menu does not cover it.
- **Tests.** The held selection maps across streamed edits, Escape stops a stream before it closes the panel, undo removes a streamed reply in one step, and the panel follows its anchor while the reply grows. [Plate AI menu](/Volumes/AlirezaDev/Codes/NextJs/plate/apps/www/src/registry/ui/ai-menu.tsx) · [Plate cursor overlay](/Volumes/AlirezaDev/Codes/NextJs/plate/packages/selection/src/react/CursorOverlayPlugin.tsx)

### Adding a dependency or entry

For a new Tiptap package, add it to the root catalog, the React development and optional peer declarations, and the Block Editor registry dependency list at the pinned release, then run `vp install` and `vp run registry`. For a new public subpath, update `packages/react/entries.json`, `package.json#exports`, and `publishConfig.exports` together; `test/manifest.test.ts` checks them.

## Exports

- [ ] Publish `@erbium-ui/react/editor/schema/block` when validation, server rendering, or migration has a caller. Check its import graph in that runtime first, and keep HTML, Markdown, and other conversion dependencies off the interactive entry.
- [ ] Detect extension name collisions if the preset starts allowing replacements or overlapping features.
- [ ] Install the registry in a clean project outside the workspace after the next dependency change.

## Feature ownership

| Feature | React package | Registry and application |
| --- | --- | --- |
| Root and content | Instance lifecycle, SSR-safe mounting, editor attributes, read-only state, and subscriptions | Registry styles the document through `styles/editor.css`. App owns loading, saving, and document identity. |
| Document schema | Node and mark names, nesting, attributes, parsing, serialization, and extension composition | Registry styles rendered content through each block's `classNames` and supplies opt-in React views. App selects the preset and owns persisted data. |
| Editing rules | Enter, Backspace, shortcuts, input and paste rules, history, and schema-aware transactions | Registry presents shortcut hints. App selects the feature configuration. |
| Commands and toolbars | `EditorCommand`, `editorCommands`, active and enabled state, selection preservation, and toolbar behavior | Registry chooses buttons, icons, labels, grouping, and layout. Apps add their own commands. |
| Slash, mentions, and emoji | Suggestion trigger and range, query lifecycle, filtering, keyboard interaction, dismissal, and execution | Registry presents options. App supplies mention data or async search. |
| Selection popover and link editing | Selection sources, visibility rules, views that hold the selection, link commands, and focus handoff | Registry styles the toolbar, panels, form, and the held selection. |
| Block handles and menus | Block targeting, drag and drop, selection mapping, and block commands | Registry supplies the grip and menu layout. |
| Images and other node views | Schema, view lifecycle, editable content, and node commands | Registry supplies styled views. App provides upload, storage, and external services. |
| Tables, details, and ToC | Native extensions first, with commands and subscriptions around them | Registry styles controls and nodes. Reuse Erbium's ToC presentation where it fits. |
| Collaboration, comments, and AI | Editor-facing adapters when a feature needs them, using public extensions | App owns transport, identity, authorization, persistence, and service calls. |

## Upstream checks

Use the [local Tiptap checkout](/Volumes/AlirezaDev/Codes/ReactJs/tiptap) at the `v3.35.2` tag, the release the workspace pins; its package manifests still read `3.30.3`. Recheck each API against the installed package before adopting it from an example. The Simple Editor and Notion-like templates in `/Volumes/AlirezaDev/Codes/Playground/tiptap` are feature references only: they use Ariakit and Floating UI, where Erbium uses Base UI.

- [ ] **Empty-block menus.** Evaluate `FloatingMenu` for the gutter insertion brief, or a selection popover with a caret source, with multiple editors and nested scroll or dialog containers. [FloatingMenu](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/react/src/menus/FloatingMenu.tsx)
- [ ] **Schema and IDs.** List the supported nodes, marks, and attributes with Markdown fixtures. Define which blocks are actionable, including list items and nested blocks. If block links or comments enter scope, evaluate public UniqueID and define its behavior for split, merge, move, paste, duplicate, undo, and older documents. [UniqueID source](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/extension-unique-id/src/unique-id.ts)
- [ ] **IME.** Test composition with the slash menu open, since Suggestion handles Arrow keys and Enter before the default keymaps.
- [ ] **Public extensions.** Prefer public Tiptap versions of Details, FileHandler, Emoji, Mathematics, and Node Range when those features enter scope. The table of contents does not use Tiptap's extension, which writes heading IDs into the document; Markdown has nowhere to keep them. `useEditorHeadingsSource` reads the headings and maps their positions instead. Links to headings wait for the stable-ID decision. Pro and service-dependent features are out of scope. [Tiptap open-source announcement](https://tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap) · [Tiptap Pro license](https://tiptap.dev/pro-license)

## Release questions

- [ ] Decide the first-release feature scope. Confirm whether block links or comments need stable IDs at launch, which block types are addressable, and whether server validation or static rendering has a first consumer.
- [ ] Record the upstream APIs chosen for each new feature here when it lands.
