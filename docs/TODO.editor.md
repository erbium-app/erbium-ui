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
- [x] Task items render a Base UI checkbox through a React node view. The block preset takes a styled `taskCheckbox`, and the recipe passes Erbium's Checkbox.
- [x] Top-level block dragging, plus duplicate, delete, move up, and move down through the grip menu and selection-based menu.

### Remaining implementation briefs

Start with **link editing**, then **empty-document guidance and gutter insertion**. History and the additional formatting controls can ship independently. Finish the block-target contract before **Turn into** or **nested reordering**. Ship tables and images as separate changes.

#### 1. Link editing

- [x] **Deliverable.** Add a Link control to the floating toolbar. Open a Base UI popover with a URL field, Apply, and Remove when editing an existing link. Enable the control for a text selection or a caret inside a link.
- **React.** Enable StarterKit Link in `schema/block.ts`, with editing clicks kept in the editor. Put validation, selection capture and resolution, and commands in `link/`. Use the native link commands. Expand the mark range when editing or removing an existing link from a caret. Keep the saved selection valid while the input has focus. Map it across document changes or dismiss the form if its target is gone. Expose a composed control through `editor/index.ts`.
- **Registry.** Style the trigger and form in the Block Editor recipe. Let Base UI own the popover and focus within it. Keep the selection toolbar available while its portalled link form is open. Return focus to the editor on Apply, Remove, and Escape.
- **Done when.** A selected phrase can be linked, an existing URL is prefilled and editable, and removing the link leaves its text in place. Enter applies, Escape cancels, unsupported URLs keep the form open, and read-only or external editors without Link cannot apply a change. One undo reverses a successful edit. [Simple Editor link hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/link-popover/use-link-popover.ts) · [Tiptap Link](https://tiptap.dev/docs/editor/extensions/marks/link)

#### 2. Empty-document guidance and gutter insertion

- [ ] **Deliverable.** Show an empty-document hint and provide a gutter add button beside the top-level block grip. At an empty block, open insertion there. At a populated block, insert an empty paragraph immediately after it and open insertion there.
- **React.** Configure the public Placeholder extension through the block preset and keep placeholder text out of persisted JSON. Put the gutter action beside the block target logic in `block-menu/` and reuse `slash-menu/` for the menu. Check that the selected boundary accepts a paragraph. If the trigger uses a temporary slash, track its range, replace it on selection, and remove it on cancellation. Escape after typing a slash directly should preserve the typed text.
- **Registry.** Draw the hint from the placeholder decoration and compose the add button beside the grip. Add a keyboard-accessible entry for the same action through the selection-based menu.
- **Done when.** The hint disappears while typing and is absent in read-only. Adding after a heading or list preserves that whole block. Keyboard, pointer, Escape, outside click, undo, and reordering after dismissing the menu work in a scrolling editor. [Notion-like slash trigger](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/slash-command-trigger-button/use-slash-command-trigger.ts)

#### 3. History buttons

- [ ] **Deliverable.** Add Undo and Redo to the persistent editor header.
- **React.** Reuse the preset's UndoRedo extension. Expose typed actions with enabled state from `editor.can()`, guarded against read-only and missing commands. Keep history actions momentary, with no pressed state. Return focus to the editor when activated with a pointer and keep keyboard navigation available in the header.
- **Registry.** Compose labeled Base UI controls and use the existing toolbar/button styles.
- **Done when.** Buttons reflect empty history, undo a slash insertion or block move, redo it, and disable Redo after a new edit. Existing shortcuts still work and separate editor instances have separate histories. [Simple Editor undo/redo hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/undo-redo-button/use-undo-redo.ts)

#### 4. Turn into

- [ ] **Deliverable.** Add a **Turn into** submenu to both block-action menus for compatible paragraphs, headings, quotes, and supported list types. Start with a single targeted top-level block.
- **React.** Extend `block-menu/core.ts` to resolve the target using the same top-level contract as Move and Duplicate. Share native block commands with slash insertion where the transformation semantics match. Keep slash-range deletion in the slash feature. Disable the current type and conversions that would lose content or violate the schema. Let native commands handle structured list conversion where supported.
- **Registry.** Use the existing Base UI menu and submenu parts with labels and selected state.
- **Done when.** Conversion affects the hovered block from the grip and the selected block from the keyboard menu. Text, compatible marks, and list items survive supported conversions. Unavailable transformations leave the document intact, and one undo restores the previous block. [Notion-like drag context menu](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/drag-context-menu/drag-context-menu.tsx)

#### 5. Additional formatting

- [ ] **Deliverable.** Ship alignment, colors, and script marks as separate groups. Add paragraph and heading alignment through public TextAlign. Add text colors through TextStyle and Color, and extend Highlight for explicit color choices. Add Subscript and Superscript through their public extensions. Evaluate Typography separately because its input rules change typed text.
- **React.** Register schema extensions in `schema/block.ts` and add typed commands alongside `EditorToolbar.Command` or in a colocated feature if a control needs more than pressed and enabled state. Support applying and clearing colors and alignment. Preserve the existing default highlight mark for previously saved documents. Keep palette choices in the registry and use direction-aware labels for alignment.
- **Registry.** Use Base UI menus or popovers for grouped controls. Supply accessible color names and expose the current choice. Keep the selection active across popup focus.
- **Done when.** Desktop and narrow layouts support mouse and keyboard. Mixed selections have accurate state, choosing and clearing a value are undoable, inline code does not receive incompatible marks, and the added attributes survive JSON and HTML round trips. [Simple Editor alignment hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/text-align-button/use-text-align.ts) · [Simple Editor highlight hook](/Volumes/AlirezaDev/Codes/Playground/tiptap/simple-editor/components/tiptap-ui/color-highlight-button/use-color-highlight.ts)

#### 6. Tables

- [ ] **Deliverable.** Add `/table` to insert a small table with a header row. Provide contextual commands for inserting and deleting rows and columns and deleting the table.
- **React.** Add public TableKit to the schema and use native `insertTable` and table commands. Keep command availability and cell-selection behavior in the React feature. Test the existing slash trigger replacement at the table boundary, where the inserted structure may change the selection.
- **Registry.** Style cells and the scroll container. Compose a contextual Base UI menu with a keyboard-accessible trigger. Leave merging, resizing, and custom cell views for separate follow-ups.
- **Done when.** Slash insertion can be undone as one change, Tab moves between cells, row and column commands reflect the current cell selection, and narrow layouts keep overflow inside the editor. The table round-trips through JSON and renders in read-only. [Tiptap TableKit](https://tiptap.dev/docs/editor/extensions/functionality/table-kit)

#### 7. Images

- [ ] **Deliverable.** Add an Image slash item that opens a URL and alt-text form. Use the public Image extension for a block image.
- **React.** Keep pending insertion targets and URL validation inside an image feature. Accept HTTP(S) URLs and use `setImage` after confirmation. Preserve the insertion position across focus changes. On cancellation, dismiss cleanly without inserting an image or leaving an orphaned trigger. Use the same focus contract as Link.
- **Registry.** Style the form, preview, and image block. The application owns uploads and storage. Define that adapter before adding file picker, paste, or drop uploads.
- **Done when.** Valid URLs insert at the chosen position with the specified alt text, invalid URLs leave the form open, Escape restores editor focus, undo removes the image, and JSON and read-only rendering retain the image attributes. [Tiptap Image](https://tiptap.dev/docs/editor/extensions/nodes/image)

#### 8. Nested reordering

- [ ] **Deliverable.** Support moving items within bulleted, numbered, and task lists through Tiptap's native nested drag handling. Keep the current top-level drag and keyboard actions available.
- **React.** Check the installed React Drag Handle's `nested` options in `block-menu/`. Restrict targeting to supported item containers and keep the native drop transaction. Keep nested item targets distinct from top-level block-action targets. Use the same target contract for a keyboard move path if adding nested move actions.
- **Registry.** Position the nested grip at the logical leading edge and make the target and drop position clear. Keep grips out of task checkbox hit areas.
- **Done when.** Reorder an item while preserving its descendants and task completion state, undo it, and reject drops that the schema cannot accept. Verify pointer drops, top-level sorting, selection visibility after dropping, and right-to-left layout in Storybook. [Tiptap React Drag Handle](https://tiptap.dev/docs/editor/extensions/functionality/drag-handle-react)

### Completion checklist for each brief

1. Use public, free Tiptap packages only. Check the installed package and exact version before adopting an API from an example. Keep command logic, capability checks, and document positions in the React package. Keep styling, icons, labels, and composition in the registry. Use the existing editor instance context and add feature-local state where the interaction needs it.
2. Start in `packages/react/src/editor/schema/block.ts`, `presets/block.ts`, or the namespace directory the control belongs to. Wire new controls through `packages/ui/src/blocks/block-editor.tsx` and exercise them in `packages/showcase/src/block-editor/variants/overview.tsx`. Use the existing editor entry for shared parts and props.
3. For each new Tiptap dependency, align the root catalog, React development and optional peer declarations, and the Block Editor registry dependency list with the workspace Tiptap release. Run `vp install` and regenerate output with `vp run registry`. If a public subpath is necessary, update the source exports, publish exports, and entry manifest together.
4. Verify managed and external editors. An external instance without the relevant extension must stay usable, with the control disabled or omitted. Exercise read-only state, teardown, selection and focus, and undo when they apply. Preserve existing Tiptap JSON.
5. Update [the headless API docs](../packages/content/react/editor.md) and [the styled block docs](../packages/content/components/block-editor/index.md) when the public behavior changes. Run targeted `vp check`, `vp run react:test`, and `vp run react:build`. Run `vp run registry:check` after staging generated changes and verify the feature in Storybook. Mark the brief done only after its acceptance checks pass, and commit each independent slice.

## Directory and export plan

```text
packages/react/src/editor/
  index.ts                     # Editor namespace, hooks, and public types
  parts.tsx                    # Root and Content
  context.ts                   # Shared editor instance
  schema/
    block.ts                   # Shared block schema configuration
    nodes/                     # Custom nodes and marks as needed
  presets/
    block.ts                   # Block schema plus editing behavior
  toolbar/
    parts.tsx                  # Toolbar command buttons
  bubble-menu/
    parts.tsx                  # Floating toolbar at the selection
  slash-menu/
    plugin.ts                  # Native suggestion plugin registered by the root part
    actions.ts                 # Resolve and execute block insertion
    parts.tsx                  # Unstyled popup and option interaction
  block-menu/
    core.ts                    # Resolve and operate on the top-level block
    parts.tsx                  # Native handle, Base UI block menu, and action items
  link/
    core.ts                    # Capture, map, apply, and remove the target link
    parts.tsx                  # Base UI popover, trigger, form, input, and remove
  task-item/
    view.tsx                   # React node view with a Base UI checkbox

packages/ui/src/
  editor/                      # Styled parts, one registry item per file
    editor.tsx                 # Root, content typography, toolbar, command, extensions
    editor-selection-toolbar.tsx
    editor-link.tsx
    editor-slash-menu.tsx
    editor-block-menu.tsx      # Grip, block menu, and block actions
  blocks/
    block-editor.tsx           # Default recipe composed from editor/

apps/<app>/
  editor/                      # Document services and product composition
```

- [x] Publish `@erbium-ui/react/editor` for the compound parts, selector-based state access, and an instance escape hatch. Keep Tiptap as the source of truth for document and selection state. Make document updates and explicit document replacement separate APIs.
- [x] Publish `@erbium-ui/react/editor/presets/block` for native Tiptap extensions configured together. The preset accepts additional extensions.
- [ ] Detect extension name collisions if preset configuration begins allowing replacements or overlapping features.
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

Use the [local Tiptap checkout](/Volumes/AlirezaDev/Codes/ReactJs/tiptap) as the implementation reference. The review used commit `484adbeeb`, whose React and Suggestion manifests report `3.30.3`. Erbium currently pins Tiptap `3.35.2`, and the examples declare their own version ranges. Before implementation, compare the selected public release with the checkout and recheck each API used here.

- [ ] **Slash suggestions.** Start with `@tiptap/suggestion`. Its current API includes query, range, keyboard callbacks, cancellable async items, dismissal, and managed popup mounting. The upstream React demo uses `ReactRenderer` with `props.mount()` and teardown on exit. Use that managed path as the baseline. Compare a Base UI-hosted popup using the supplied anchor only if it preserves editor focus and the suggestion lifecycle. Choose one owner for anchoring, mounting, and dismissal. Verify IME, Arrow keys, Enter, Escape, pointer selection, outside click, and scroll repositioning. Apply insertion and trigger replacement in one transaction. [Suggestion API](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/suggestion/src/types.ts) · [React positioning demo](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/demos/src/Examples/SuggestionPositioning/React/suggestion.js)
- [ ] **Selection and empty-block menus.** Start with `BubbleMenu` for selection UI and evaluate `FloatingMenu` for empty-block controls. Use the React menu entry in the selected Tiptap release. Compare Base UI for an interaction with an explicit trigger, such as a link form or a dropdown inside the toolbar. Test selection persistence, focus return, multiple editors, and nested scroll or dialog containers. [BubbleMenu](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/react/src/menus/BubbleMenu.tsx) · [FloatingMenu](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/react/src/menus/FloatingMenu.tsx)
- [ ] **Block handle.** Start with the public Tiptap React Drag Handle and its node-target callbacks. Use Base UI for the associated action menu. Verify targeting across edits and scroll, handle locking while the menu is open, nested blocks if enabled, and keyboard-accessible move actions. Keep document positions inside the headless layer. Resolve or map the target as the document changes. [React DragHandle](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/extension-drag-handle-react/src/DragHandle.tsx)
- [ ] **Schema and IDs.** List supported nodes, marks, and attributes with representative JSON fixtures. Define what counts as an actionable block, including list items and nested blocks. If a release includes persistent block links or comments, evaluate the public UniqueID extension and define behavior for splitting, merging, moving, pasting, duplicating, undoing, and loading older documents. [UniqueID source](/Volumes/AlirezaDev/Codes/ReactJs/tiptap/packages/extension-unique-id/src/unique-id.ts)
- [ ] **Public extension selection.** Prefer public Tiptap versions of Drag Handle, UniqueID, Details, FileHandler, Emoji, Mathematics, Node Range, and Table of Contents when those features enter scope. This backlog is limited to free extensions and local editor behavior. Keep Pro blocks and service-dependent capabilities outside this release scope. [Tiptap open-source announcement](https://tiptap.dev/blog/release-notes/were-open-sourcing-more-of-tiptap) · [Tiptap Pro license](https://tiptap.dev/pro-license)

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

- [x] Prove the seam with the editing surface, formatting, slash insertion, and a registry install.
- [x] Validate that a second styled treatment can use the same headless preset and actions. The Editor overview composes a static toolbar from the same parts.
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

The headless `EditorBlockMenu.Item` uses the selection to resolve a single top-level block. Duplicate, Delete, Move up, and Move down validate schema constraints and each apply one transaction. The styled editor exposes the actions in a keyboard-accessible Base UI menu. The pointer grip uses Tiptap’s native React Drag Handle for hover targeting and reordering. The block preset enables a drop cursor, and the registry provides the grip, gutter, and drop-indicator styling. The selection-based menu remains available for keyboard moves.

The Notion-style reference checks neighboring siblings for movement and treats duplication as a single edit. Erbium swaps siblings in one replacement, preserving the selection inside the moved block. [Move reference](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/move-node-button/use-move-node.ts) · [Duplicate reference](/Volumes/AlirezaDev/Codes/Playground/tiptap/notion-like-editor/components/tiptap-ui/duplicate-button/use-duplicate.ts)
