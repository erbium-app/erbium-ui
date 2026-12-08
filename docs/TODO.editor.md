# Erbium editor implementation TODO

## Decisions

- Publish the headless editor in `@erbium-ui/react`. Ship styled parts and a ready-to-use block editor through the existing Erbium registry.
- Support both a managed editor created by Erbium and an existing Tiptap instance supplied by the consumer. Only the creator destroys the instance. Document which features require extensions already registered on an external instance and how unavailable controls behave.
- Put insertion commands and editor behavior behind the React package. Registry items configure and present actions through the public API. Consumers who need custom commands register them through the headless feature API.
- Prefer native Tiptap extensions and lifecycle hooks. Use Base UI for controls and evaluate overlapping popup behavior against focus, positioning, dismissal, and accessibility requirements before choosing one owner.
- Use native Tiptap JSON with an explicit block schema, following the document shape of the Tiptap examples. First-release scope and the stable-ID contract are open.
- For other packages, copy the dependency direction and export rule. Start with one public React entry and colocate behavior and parts. Introduce server-safe or feature subpaths when callers need them. The editor's schema and preset directories are specific to editors.

## Free feature checklist

This pass follows the Simple Editor and Notion-like examples for native extensions and keeps the styled controls in the Erbium registry. The examples share nested task items and Tiptap Highlight. The current toolbar uses one theme-aware highlight color. Keep this checklist to public, free extensions and local editor behavior. [Simple Editor](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-templates/simple/simple-editor.tsx) · [Notion-like Editor](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-templates/notion-like/notion-like-editor.tsx)

### Implemented

- [x] Paragraphs, headings, quotes, code blocks, dividers, and bulleted, numbered, and nested task lists.
- [x] Slash insertion with aliases, phrase search, pointer and keyboard selection, and Escape dismissal. Find the task list with `/checklist`.
- [x] Selection toolbar with bold, italic, underline, strikethrough, inline code, and highlight. Local undo and redo are available through keyboard shortcuts.
- [x] Top-level block dragging, plus duplicate, delete, move up, and move down through the grip menu and selection-based menu.

### Remaining

- [ ] **Link editing.** Use StarterKit Link and a Base UI form for adding, editing, and removing links. Preserve selection and restore editor focus when the form closes. Reference the Simple Editor link popover.
- [ ] **Empty-document guidance and gutter insertion.** Use Tiptap Placeholder for an empty document. Connect a gutter add button to the existing Suggestion menu. Reference the Notion-like placeholder and slash trigger.
- [ ] **Block conversion and history buttons.** Add a Turn into menu for compatible text and list blocks and expose the existing undo and redo commands in persistent controls. Reference the Notion-like drag context menu and Simple Editor history controls.
- [ ] **More formatting.** Add paragraph and heading alignment, highlight colors, text colors, and subscript and superscript. Use public text-alignment and mark extensions as in the two templates. Evaluate Typography input rules separately because they change what typing inserts.
- [ ] **Tables and images.** Use the public Table and Image extensions. Cover insertion and row and column actions for tables. Start images with URL insertion and alt text. Define an application upload adapter before adding picker, paste, or drop uploads.
- [ ] **Nested reordering.** Evaluate native nested drag targeting for list and task items. Verify nested drops, undo, focus, and right-to-left positioning alongside the existing top-level controls.

## Directory and export plan

```text
packages/react/src/editor/
  index.ts                     # Editor namespace, hooks, and public types
  parts.tsx                    # Root, Content, Toolbar, Command
  context.tsx                  # Instance ownership and subscriptions
  schema/
    block.ts                   # Shared block schema configuration
    nodes/                     # Custom nodes and marks as needed
  presets/
    block.ts                   # Block schema plus editing behavior
  features/
    slash-menu/
      extension.ts             # Native suggestion configuration
      actions.ts               # Resolve and execute block insertion
      parts.tsx                # Unstyled popup and option interaction
    block-handle/
      actions.ts               # Resolve and operate on the target block
      parts.tsx                # Unstyled handle and block controls
    link/
      actions.ts               # Read and update the selected link
      parts.tsx                # Unstyled link editor

packages/ui/src/
  components/
    editor.tsx                 # Styled editor parts
    editor-slash-menu.tsx      # Styles, labels, and icons
    editor-block-handle.tsx    # Styled controls
  blocks/
    block-editor.tsx           # Default installable recipe

apps/<app>/
  editor/                      # Document services and product composition
```

- [ ] Publish `@erbium-ui/react/editor` for the compound parts, selector-based state access, and an instance escape hatch. Keep Tiptap as the source of truth for document and selection state. Make document updates and explicit document replacement separate APIs.
- [ ] Publish `@erbium-ui/react/editor/presets/block` for native Tiptap extensions configured together. Allow explicit feature additions and documented configuration. Detect extension name collisions instead of relying on registration order.
- [ ] Keep the schema configuration reusable internally from day one. Publish `@erbium-ui/react/editor/schema/block` when validation, rendering, or migration has a concrete caller. Verify the import graph in the relevant server runtime before registering the entry. Keep HTML, Markdown, and other conversion dependencies off the interactive entry unless it needs them.
- [ ] Register public subpaths in `packages/react/entries.json`, source exports, and `publishConfig.exports`. Keep client directives in the React build. Follow the optional-peer pattern for shared Tiptap runtime packages and declare required peers in the registry builder. Verify a clean registry install outside the workspace. [Entry manifest](../packages/react/entries.json) · [Registry dependency handling](../packages/ui/scripts/build-registry.mjs)

## Feature ownership

| Feature | React package | Registry and application |
| --- | --- | --- |
| Root and content | Instance lifecycle, SSR-safe mounting, editor attributes, read-only state, and subscriptions | Registry styles the surface and document content. App owns loading, saving, and document identity. |
| Document schema | Node and mark names, nesting, attributes, parsing, serialization, and extension composition | Registry styles rendered content and may supply node views through feature configuration. App selects the preset and owns persisted data. |
| Editing rules | Enter, Backspace, shortcuts, input and paste rules, history, and schema-aware transactions | Registry presents shortcut hints. App selects the desired feature configuration. |
| Commands and toolbar | Action IDs, active and disabled state, selection preservation, transaction execution, and accessible toolbar behavior | Registry chooses buttons, icons, labels, grouping, and layout. |
| Slash, mentions, and emoji | Suggestion trigger and range, query lifecycle, filtering, keyboard interaction, dismissal, and execution | Registry presents options. App supplies mention data or async search through the feature API. |
| Selection toolbar and link editing | Selection anchoring, visibility rules, link commands, and focus handoff | Registry styles the toolbar, form, and popover. |
| Block handles and menus | Block targeting, drag and drop, selection mapping, duplicate, delete, turn into, and keyboard move actions | Registry supplies handle chrome and menu layout. |
| Images and other node views | Schema, view lifecycle, editable content integration, and node commands | Registry supplies styled views. App provides upload, storage, and external services. |
| Tables, tasks, details, and ToC | Native extensions first. Erbium owns reusable commands and subscriptions around them. | Registry styles controls and document nodes. Reuse Erbium's ToC presentation where it fits. |
| Collaboration, comments, and AI | Reusable editor-facing adapters when the feature needs them. Use public extensions where available. | App owns transport, identity, authorization, persistence, and service calls. |

## Upstream implementation checklist

Use the [local Tiptap checkout](/Volumes/AlirezaDev/Codes/ReactJs/tiptap) as the implementation reference. The review used commit `484adbeeb`, whose React and Suggestion manifests report `3.30.3`. The installed Notion example declares a different version range. Before implementation, compare the selected public release with the checkout and recheck each API used here.

- [ ] **Slash suggestions.** Start with `@tiptap/suggestion`. Its current API includes query, range, keyboard callbacks, cancellable async items, dismissal, and managed popup mounting. The upstream React demo uses `ReactRenderer` with `props.mount()` and teardown on exit. Use that managed path as the baseline. Compare a Base UI-hosted popup using the supplied anchor only if it preserves editor focus and the suggestion lifecycle. Choose one owner for anchoring, mounting, and dismissal. Verify IME, Arrow keys, Enter, Escape, pointer selection, outside click, and scroll repositioning. Apply insertion and trigger replacement in one transaction. [Suggestion API](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/suggestion/src/types.ts) · [React positioning demo](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/demos/src/Examples/SuggestionPositioning/React/suggestion.js)
- [ ] **Selection and empty-block menus.** Start with `BubbleMenu` for selection UI and evaluate `FloatingMenu` for empty-block controls. Use the React menu entry in the selected Tiptap release. Compare Base UI for an interaction with an explicit trigger, such as a link form or a dropdown inside the toolbar. Test selection persistence, focus return, multiple editors, and nested scroll or dialog containers. [BubbleMenu](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/react/src/menus/BubbleMenu.tsx) · [FloatingMenu](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/react/src/menus/FloatingMenu.tsx)
- [ ] **Block handle.** Start with the public Tiptap React Drag Handle and its node-target callbacks. Use Base UI for the associated action menu. Verify targeting across edits and scroll, handle locking while the menu is open, nested blocks if enabled, and keyboard-accessible move actions. Keep document positions inside the headless layer. Resolve or map the target as the document changes. [React DragHandle](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/extension-drag-handle-react/src/DragHandle.tsx)
- [ ] **Schema and IDs.** List supported nodes, marks, and attributes with representative JSON fixtures. Define what counts as an actionable block, including list items and nested blocks. If a release includes persistent block links or comments, evaluate the public UniqueID extension and define behavior for splitting, merging, moving, pasting, duplicating, undoing, and loading older documents. [UniqueID source](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/extension-unique-id/src/unique-id.ts)
- [ ] **Public extension selection.** Prefer public Tiptap versions of Drag Handle, UniqueID, Details, FileHandler, Emoji, Mathematics, Node Range, and Table of Contents when those features enter scope. Use independently implemented features, license-compatible dependencies, or application adapters for Pro-only capabilities. Evaluate redistribution against the specific source and version. [Tiptap open-source announcement](https://tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap) · [Tiptap Pro license](https://tiptap.dev/pro-license)

## Reference patterns

| Reference | What shaped the design |
| --- | --- |
| [Erbium Pagination](../packages/ui/src/components/pagination.tsx) | Keep the stable parts and behavior in the React package. Style them through wrappers that use the existing registry conventions. |
| [Typist exports](/Volumes/AlirezaDev/Codes/Editor/typist/src/index.ts) and [suggestion example](/Volumes/AlirezaDev/Codes/Editor/typist/stories/typist-editor/extensions/mention-suggestion.ts) | The editor, kits, serializers, and suggestion hooks ship independently of the Reactist and Tippy.js example UI. Erbium adopts that separation and uses the current Tiptap suggestion lifecycle for mounting. |
| [Umo editor](/Volumes/AlirezaDev/Codes/VueJs/editor/src/components/editor/index.vue) and [TDesign integration](/Volumes/AlirezaDev/Codes/VueJs/editor/vite.config.js) | Treat editor features, document chrome, and services as distinct responsibilities. Umo composes them into an application with TDesign Vue Next. Erbium's registry recipe stops at the reusable editing surface. |
| [editorcn registry](/Volumes/AlirezaDev/Codes/Packages/editorcn/scripts/registry/config.ts) and [slash setup](/Volumes/AlirezaDev/Codes/Packages/editorcn/packages/block-editor/src/extensions/slash-command/suggestion.ts) | Borrow registry distribution and compound composition. Keep transaction logic and popup lifecycle in the headless package. Erbium uses Base UI across its own controls, so a Radix variant layer is outside the proposed design. |
| [Plate slash plugin](/Volumes/AlirezaDev/Codes/NextJs/plate/packages/slash-command/src/lib/BaseSlashPlugin.ts) and [Potion app kit](/Volumes/AlirezaDev/Codes/NextJs/potion/src/components/editor/editor-kit-app.tsx) | Borrow the behavior-to-view dependency direction. Share one schema and compose app features through configuration, reducing the duplication between registry and application kits. |
| [Tiptap Notion-style template](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-templates/notion-like/notion-like-editor.tsx) | Use the feature composition and document model as references. The template mixes Radix, Ariakit, Base UI helpers, and Floating UI. Erbium chooses each control's owner against the current upstream implementation and keeps service configuration in the app. |

## Implementation order and release questions

- [ ] Prove the seam with paragraph and heading nodes, the editing surface, one formatting command, and slash insertion. Install the styled recipe from the registry and render a second treatment with the same preset and actions.
- [ ] Verify keyboard interaction, selection, undo, read-only behavior, and cleanup in both instance ownership modes. Verify registry dependencies, package exports, and the story in Storybook or docs.
- [ ] Decide first-release feature scope after the slice. Confirm whether block links or comments require stable IDs at launch, which block types are addressable, and whether server validation or static rendering has an initial consumer.
- [ ] Add further features in independently testable slices. Record the chosen upstream APIs and any Base UI overlap decision here when each feature lands.

## Phase 1 stages

The foundation, formatting, and slash insertion stages are implemented. The registry includes a Block Editor recipe and Storybook overview. The slash menu uses Tiptap Suggestion to keep focus in the document and position the popup.

Automated integration covers selection formatting, slash keyboard and pointer actions, Escape, undo, and independent editor instances. The generated registry files were installed in an isolated consumer with the published React export map and passed a server-render smoke test. Browser interaction and IME behavior remain manual checks before release.

1. **Foundation.** Add the editor entry, optional Tiptap peers, the block preset, and managed and external instance ownership. Establish a checked registry item and document the public API.
2. **Formatting.** Exercise the Base UI toolbar with an editor-owned Bold command. Verify that updating the document, selecting text, or switching to read-only updates the relevant controls.
3. **Block insertion.** Implement native Tiptap Suggestion with paragraph and heading actions. Verify the input, focus, and positioning contract before choosing any Base UI popup integration.
4. **Integration.** Cover editor teardown, selection and undo, independent instances, and registry install. Run the initial recipe in Storybook or docs before deciding which features enter the first release.

## Block action slice

The headless `Editor.BlockAction` uses the selection to resolve a single top-level block. Duplicate, Delete, Move up, and Move down validate schema constraints and each apply one transaction. The styled editor exposes the actions in a keyboard-accessible Base UI menu. The pointer grip uses Tiptap’s native React Drag Handle for hover targeting and reordering. The block preset enables a drop cursor, and the registry provides the grip, gutter, and drop-indicator styling. The selection-based menu remains available for keyboard moves.

The Notion-style reference checks neighboring siblings for movement and treats duplication as a single edit. Erbium swaps siblings in one replacement, preserving the selection inside the moved block. [Move reference](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/move-node-button/use-move-node.ts) · [Duplicate reference](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/duplicate-button/use-duplicate.ts)
