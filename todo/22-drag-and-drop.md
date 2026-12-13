# 22 — Drag and drop

Reviewed 2026-12-03.

Scope: sortable lists, reordering between containers, and swapping or replacing items. Docking panels and user-arranged layouts are out of scope for now; `react-resizable-panels` keeps covering fixed resizable splits.

## Composer interactions

External file intake already uses the [Dropzone router](../packages/react/src/dropzone/router.ts). Keep its native file detection and page fallback separate from pointer and keyboard sorting. See the [composer inventory](./26-composer.md#current-implementation).

- [ ] Test dragging a file into the page from outside the window, leaving or canceling, and dropping with a modal open. Check the overlay in both themes. Confirm a single recipient and no focus change.
- [ ] Use the queued prompt list to prove reorder by stable ID, keyboard move actions, focus recovery and position announcements. Keep order and rollback in the queue owner.
- [ ] Verify that moving a queue row, an attachment or an editor block never activates file intake. Moving an attachment must preserve its inline mentions and upload attempt.

## Decision

Use `@dnd-kit/react` (the rewrite on `@dnd-kit/dom`, not the legacy `@dnd-kit/core`). It drags with pointer events, so the overlay, placeholder and drop states are our own markup and tokens, and it ships keyboard dragging, screen-reader announcements and live sorting. It is still 0.x (0.5.3 at review), so pin an exact version until 1.0.

Considered and set aside:

- **Pragmatic drag and drop.** Native HTML5 drag: browser-drawn previews we cannot style or animate, no built-in sorting motion, and no built-in keyboard dragging. Revisit only for file or text drops from outside the page, cross-window or iframe drags, or very large virtualized boards; it can sit beside dnd-kit for those.
- **React Aria drag and drop.** Best accessibility, but tied to React Aria collections (`GridList`, `ListBox`, `Tree`), which do not compose with Base UI parts.
- **Motion `Reorder`.** No keyboard support, single container, weak scroll-container handling. Not a foundation.
- **`@hello-pangea/dnd`.** Lists and boards only, in maintenance mode.
- **SortableJS, `@formkit/drag-and-drop`, Swapy.** Mutate the DOM or own state outside React; Swapy is not accessible.
- **`react-dnd`, `react-beautiful-dnd`.** Legacy or deprecated.

## Open

- [ ] **Shape the API first.** Report the parts and API before building: a thin styled wrapper in `packages/ui` around `@dnd-kit/react`, or `packages/react/src/sortable/` only if it adds behavior with durable value. Upstream keeps the behavior.
- [ ] **Styling hooks.** Map dnd-kit state to `data-slot` and data attributes (dragging, drop target, placeholder) and reuse our motion tokens for the overlay and sorting transitions.
- [ ] **Drag handles.** Decide handle versus whole-item activation, and how handles combine with buttons and menus inside an item.
- [ ] **Sortable list.** Vertical and horizontal lists, including inside `ScrollArea` with auto-scroll.
- [ ] **Multiple containers.** Move items between lists and into empty lists, such as a board.
- [ ] **Swap and replace.** Swap two items in a grid, and drop one item onto another to replace it, via custom collision detection or `onDragEnd` logic.
- [ ] **Keyboard and screen readers.** Verify keyboard dragging, and localize the announcements so they match the surrounding language.
- [ ] **RTL.** Confirm that arrow-key movement follows direction in RTL; patch or configure the keyboard sensor if it does not.
- [ ] **Touch.** Check activation constraints so scrolling still works on phones.
- [ ] **Reduced motion.** Drop the sorting and drop animations when reduced motion is requested.
- [ ] **Candidate adopters.** Audit existing components that would gain reordering: sidebar items, tabs, table columns, the files list.
- [ ] **Docs and stories.** Stories for each pattern, and a primitive or component page per the repository conventions.

## Later

- [ ] **Docking and layout.** Deferred. Use dockview (`dockview-react`) when users need to rearrange panels; it uses native drag, so it does not interoperate with dnd-kit items.
