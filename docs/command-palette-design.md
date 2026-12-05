# Command palette: design space and requirements

Recorded on 2026-12-05. Second iteration, with the first decisions. Nothing here is implemented; proposed names are placeholders for the API discussion.

## Goal

Turn `Command` from a filtered list in a dialog into the application's command layer: one place to find anything, run any action, drill into multi-step actions, and hand the request to AI when a command is not enough. The headless behavior ships in `@erbium-ui/react`. The styled parts ship in `packages/ui`. The palette with chat is a block.

## Decisions

Agreed on 2026-12-05.

| Topic | Decision |
| --- | --- |
| One primitive | `Command` is the only command palette primitive. All behavior and logic live in `@erbium-ui/react/command`; `packages/ui` styles its parts. There is no separate `command-palette` primitive |
| Registry | Global, one per app, provided at the app root |
| Toggle | `Mod+K` opens and closes the palette |
| Ask AI | `Mod+Enter` |
| `Escape` | Pops one level. At the root it closes the palette |
| Input | A plain text input for now. A composer primitive built on Tiptap comes later and will provide tokens, mentions and inline arguments; the palette does not build its own token input |
| Scorer | Open; see [Choosing the scorer](#choosing-the-scorer) |
| Cascader engine | Open; see [The Cascader and the palette's engine](#the-cascader-and-the-palettes-engine) |

## Sources reviewed

| Source | What it is | Version reviewed |
| --- | --- | --- |
| Erbium `Command` | `packages/ui/src/components/command.tsx`: Base UI `Autocomplete` (inline, always open) plus `Dialog`, `ModalHotkeysScope`, label-only `CommandShortcut` | `main` at `3f957e9c` |
| Erbium Cascader | `packages/react/src/cascader`: drill-in-place levels with a back row and a level label | `main` |
| cmdk | `/Volumes/AlirezaDev/Codes/ReactJs/cmdk`, `cmdk/src/index.tsx` and `ARCHITECTURE.md` | `dd2250e` (2025-10-28) |
| better-cmdk | `/Volumes/AlirezaDev/Codes/Packages/better-cmdk`, `packages/better-cmdk` (`command-menu.tsx`, `command-menu-context.tsx`, vendored `lib/cmdk`) | `a93ea32` (0.0.24, 2026-03-02) |
| coss | `/Volumes/AlirezaDev/Codes/Packages/coss`: `packages/ui/src/components/command.tsx`, `composer.tsx` and `lib/composer-*.ts`, `packages/ui/src/chat`, the Cal.com example `apps/examples/calcom/components/app/app-command.tsx`, the chat demo `apps/ui/registry/default/chat-demo` | `106c20b6` (2026-11-26) |
| TanStack Hotkeys | `/Volumes/AlirezaDev/Codes/Packages/hotkeys` docs; we use `@tanstack/react-hotkeys` | 0.29.9 |
| TanStack AI | `apps/website/src/chat/tools.ts` uses `toolDefinition` | as installed |

### What cmdk offers

- **Composition first.** Items are JSX anywhere in the tree. Each item registers itself; the DOM is authoritative and order follows render order. Selection is tracked by value, not index.
- **Filtering.** `command-score` fuzzy ranking with per-item `keywords`. `shouldFilter={false}` hands filtering to the caller for async results; `filter` replaces the scorer. `forceMount` keeps an item or group visible regardless of the query.
- **Async.** `Command.Loading` with `progress`; groups hide themselves when they have no matches.
- **State access.** `useCommandState(selector)` reads search, selected value and filtered counts.
- **Navigation.** `loop`, `vimBindings` (`Ctrl+N/J/P/K`), `disablePointerSelection`.
- **Pages, by recipe only.** The README's nested-items example keeps a `pages` stack in user state, swaps children per page, and pops on Backspace in an empty input. "Show sub-items when searching" renders deeper items only while a query exists.

Take: per-item keywords, the score-based ranking with keywords, the "sub-items appear when searching" idea, a loading part, a state selector hook, `Ctrl+N/P`. Leave: its own list engine and Radix dialog (Base UI already owns list navigation, highlight, virtualization and ARIA for us), and pages as an unmanaged recipe.

### What better-cmdk offers

- **Declarative actions.** `CommandAction`: `name`, `label`, `description` (required, written for AI), `group`, `icon`, `shortcut`, `keywords`, `semanticKey` (operation identity for overlap detection), `inputSchema`, `approvalRequired`, `disabled`, `execute(options)`, `onSelect`. The same array is meant to be shared with an AI agent library.
- **Built on a vendored cmdk.** `lib/cmdk` is cmdk with stricter context typing and null checks; it adds no pages or levels. Everything in the palette is one flat level plus chat.
- **Two modes.** `mode: "command" | "chat"`. `Mod+Enter` or an "Ask AI" row (a `forceMount` group, so it survives filtering) moves the query into chat: with no matches it starts a new chat and sends the query; with matches it switches to chat with an empty input. `Escape` in chat returns to command mode instead of closing. `onModeChange`.
- **Arguments go to the AI.** Selecting an action that has an `inputSchema` does not run it: the palette starts a chat and sends the action's label, so the model collects the arguments and calls the tool. Actions without a schema close the palette and run. On phones, the first actions without a schema become "Quick Actions" on the empty root.
- **Search text.** An action's `label` and `description` are added to its keywords, so descriptions written for the model also match searches. Duplicate `semanticKey`s warn in development.
- **Chat in the palette.** An `ExternalChat` adapter (`messages`, `sendMessage`, `status`, `addToolApprovalResponse`), streamed responses, chat history in `localStorage` with `maxConversations`.
- **Approvals and forms.** `Confirmation` parts (requested, accepted, rejected) for tool approval; an assistant form renderer driven by a JSON spec; `Task` parts for multi-step progress.
- **Mobile.** A bottom sheet, swipe up from the lower-right corner to open, "keyboard-last" layout (the sheet opens without the keyboard), quick actions, insets from `visualViewport`.

Take: one command registry that both the palette and AI read; `description` and an input schema on every command; mode switching with `Mod+Enter`; an always-available "Ask AI" row; `Escape` leaving chat before closing; approval states; keyboard-last mobile layout. Leave: Sentry telemetry, a hosted chat endpoint as the default, raw `keydown` listeners for `Mod+K` and `Mod+Enter`, bundled shadcn styles, and routing every command with arguments through the model. In our design the palette can collect arguments itself, and AI is one way to fill them (see axis 4).

### What coss offers

Our `Command` shares coss's structure (Base UI `Autocomplete` inline in a Base UI `Dialog`), so coss is the closest reference for parts and styling.

- **Dialog parts we lack.** `CommandDialogTrigger`, `CommandDialogPortal` and `CommandCreateHandle` (Base UI's dialog handle). Cal.com exports one `commandHandle` and opens the palette from header buttons as detached triggers, without lifting `open` state into the app.
- **Panel and footer.** `CommandPanel` sets the list apart as an inner card; `CommandFooter` is a bar of key hints ("↑↓ Navigate", "↵ Open", "Esc Close") that changes with the mode.
- **Ask AI in the Cal.com example.**
  - An "Ask AI" button sits in the input row with a `Tab` hint; `Tab` switches to AI mode.
  - When nothing matches, the empty state says "Press Enter to ask AI about: _query_", and `Enter` asks.
  - AI mode swaps the search input for a question input. A "Back to search" button with an `Esc` hint returns to the list; `Escape` is caught on `document` in the capture phase so it does not close the dialog.
  - The answer view shows skeleton lines while generating, then a markdown answer with reference links and an error state. One question and one answer, not a conversation. The state is a single `AIState` object (`mode`, `query`, `submittedQuery`, `response`, `referenceLinks`, `isGenerating`, `error`) held in the component.
  - Filtering uses `useAutocompleteFilter({ sensitivity: "base" })` and checks the label, the value and `keywords`, which is the keyword support Base UI lacks.
  - Shortcuts are raw `keydown` listeners on `document` that skip inputs and content-editable targets.
- **Composer.** `Composer`, `ComposerInput`, `ComposerToken`, `ComposerPopup`, `ComposerList`, `ComposerItem`, `ComposerStatus`, `ComposerActions`, `ComposerSubmit`, on a `contentEditable` editor (`lib/composer-editor.ts`, `composer-document.ts`, `composer-query.ts`).
  - Its value is structured: `ComposerValue = (text | mention | action token)[]`, where a token carries `id`, `label`, `trigger`, `kind` and `data`.
  - `triggers` are characters (`@`, `:`, `/`), each with `items`, `status` (`ready`, `loading`, `error`), a `filter` (or `null` to filter elsewhere), `maxQueryLength` and `showEmpty`.
  - Tokens render as inline text or chips. Suggestions are announced with `getSuggestionsAnnouncement(count)`. It handles paste and selection, and `submitOnEnter` and `submitOnEmptySuggestions`.
- **Chat.** `packages/ui/src/chat` is person-to-person messaging: conversation, bubbles, replies, reactions, receipts, typing, unread divider, date pills, jump to latest, and empty, loading and status states. It has no streamed replies, tool calls or approvals, so for AI replies our own `StreamingResponse`, `Message` and `Trace` stay the reference. The demo's composer uses `@` for members and `:` for emoji.

Take: dialog handle and trigger parts, the key-hint footer, the Ask AI affordance in the input row and in the empty state, `Escape` returning from AI before closing, matching on keywords, and the composer as the model for a token input (arguments, scopes and mentions as chips in the palette input and in the AI question). Leave: AI state as one ad hoc object in the component, a single question-and-answer instead of a conversation, raw `keydown` listeners, and `Tab` for Ask AI if `Tab` enters levels (see open questions).

### What TanStack Hotkeys gives us (already a dependency)

- **Scopes.** `HotkeysProvider scope exclusive` — `ModalHotkeysScope` already suspends page hotkeys while the palette is open.
- **App hotkeys.** `defineAppHotkeys` declares every shortcut by stable ID with `meta` (`name`, `group`, `description`), including `null` for unassigned actions. `useAppHotkeyList` lists shortcuts on routes that have not mounted, which is what a palette needs to show and run commands.
- **Customization.** `customHotkeys` and `onCustomHotkeysChange` persist user rebinding; `useHotkeyRecorder` records a new binding.
- **Sequences.** `['G', 'I']` style shortcuts with timeouts.
- **Display.** `useFormatForDisplay`, `useFormatForAria`, `useHotkeyHint` (our `Kbd` and `KbdHint` already use them).

### What Base UI gives us (1.9.0, `/Volumes/AlirezaDev/Codes/Packages/base-ui` at `c89b31306`)

The palette should be assembled from these before writing any behavior of its own.

| Need | Base UI part | Notes |
| --- | --- | --- |
| Input, list, highlight, ARIA | `Autocomplete` with `inline` and `open` (today's `Command`) | Keeps the query as the value. `loopFocus`, `autoHighlight="always"`, `keepHighlight`, `highlightItemOnHover` |
| Our own ranking | `filteredItems` with `useFilteredItems` | Base UI's `filter` is a yes/no predicate (`useFilter()` gives Intl.Collator `contains`, `startsWith`, `endsWith`, ignoring case, accents and punctuation). It keeps item order and does not rank or match fuzzily. The palette ranks in `core.ts` and passes the sorted result as `filteredItems` |
| Long result lists | `virtualized`, `limit` | `limit` caps the whole list, so a per-provider cap stays ours |
| Tab to complete | `mode="both"` | Inline completion of the highlighted title, Raycast-style; or keep `mode="list"` and complete on `Tab` ourselves |
| Grid levels | `grid` with `Autocomplete.Row` | Emoji, icon, color and member grids inside a level |
| Detail pane for the highlighted row | `onItemHighlighted(value, { reason })` | Drives a preview pane or secondary actions; `reason` separates keyboard from pointer |
| Live announcements | `Autocomplete.Status` | Polite region for result counts, loading and errors |
| Groups, separators, empty | `Group`, `GroupLabel`, `Collection`, `Separator`, `Empty` | As today |
| Opening from anywhere with data | `Dialog.createHandle()` / `Drawer.createHandle()` with a payload | `open({ page, args })` can ride on a handle: a row's "…" button becomes a detached trigger that opens the palette at a level with the record attached |
| Phone surface | `Drawer` with `SwipeArea`, `snapPoints` and `VirtualKeyboardProvider` | Covers better-cmdk's swipe-to-open and keyboard insets without our own `visualViewport` code |
| Undo after a command | `Toast` with `Toast.Action` | The "Undo" button for reversible commands |
| Row previews | `PreviewCard` with a shared handle | The sidebar's shared hover card pattern, for record rows |
| Parts API | `useRender`, `mergeProps`, `DirectionProvider` | Headless parts follow Base UI's `render` prop convention and read direction for RTL |

A second foundation exists: `Menu` now filters (`Menu.FilterProvider`, `Input`, `List`, `Clear`, `Empty`, with filtering inside submenus). The Cascader uses it. Menu brings action-shaped items (`Item` with `closeOnClick`, `CheckboxItem` and `RadioItem` for toggles, `LinkItem` for navigation) but always renders in a positioned popup. `Autocomplete` renders inline, so it fits a palette inside a dialog, drawer or page. The palette uses `Autocomplete`. What that means for the Cascader is explained in [The Cascader and the palette's engine](#the-cascader-and-the-palettes-engine).

### The Cascader and the palette's engine

**What the Cascader is today.** `packages/react/src/cascader` is a value picker: a trigger button shows the chosen value, and a popup lets the user drill into a tree and pick one leaf (or several). It is built on Base UI `Menu`:

- `Menu.Root`, `Menu.Trigger` and the popup parts give it the button, the positioned popup, focus and dismissal.
- `Menu.FilterProvider` with `filter={null}` gives it a search field (`Menu.Input`) while the Cascader does its own matching across the whole tree (`match`, `Cascader.Rows`).
- A branch row is a `Menu.Item` that opens its level. A leaf is a `Menu.RadioItem` (single) or a `Menu.CheckboxItem` (multiple). The Cascader keeps the selection, the open level and the query in its own state and writes hidden inputs for forms.

**What it works around today.** Each of these exists because `Menu` is an action menu, not a value picker:

- To find the highlighted row when `ArrowRight` should open a branch, `Cascader.Search` reads `aria-activedescendant` from the DOM and looks the row up by `data-value`. `Menu` has no "highlighted value" API.
- Without a search field, focus sits on the rows. A level change unmounts the focused row, so `changeLevel` uses `flushSync` and moves focus to the right row by querying the DOM.
- `Cascader.SearchClear` cancels Base UI's handler (`preventBaseUIHandler`), because `Menu.Clear` focuses the field and raises the phone keyboard after a tap.
- The three row kinds (item, radio item, checkbox item) need a type assertion because Base UI types their states separately.
- Selection, `name` and hidden inputs, and the selected-value display are all the Cascader's own, because `Menu` has no selection.
- Screen readers hear "menu" and "menu item radio" for what is really a form field with options.

**What "moving to Autocomplete" would and wouldn't mean.** Base UI's own guidance draws the line:

- `Autocomplete` is for free text with suggestions and **no remembered selection**. That is the palette (the query is the value; running a command is not selecting it). It is the wrong engine for the Cascader, which remembers a choice.
- `Combobox` is the selection-keeping sibling of `Autocomplete` (they share one internal engine, `AriaCombobox`). It has single and multiple selection, chips, `name` and form inputs, `Combobox.Value`, `onItemHighlighted` with the highlighted value, `inline`, `virtualized`, `grid`, `Status`. Base UI says to use it when the input is the trigger.
- For a **button** that opens a popup with a search field inside and remembers a choice, which is exactly the Cascader, Base UI now points to a **filterable `Select`** (`Select.FilterProvider`, `Select.Input`, `Select.List`). It landed on `master` on 2026-11-26 (#5741) and is not in any release yet; the latest is 1.9.0 (2026-10-09). Menu filtering and Select filtering are both marked **Preview** in the docs, so their API can still change.

So there are three real options for the Cascader:

| Option | What changes | Gains | Costs |
| --- | --- | --- | --- |
| Stay on `Menu` (today) | Nothing | Works now; drill-in-place is done | Keeps every workaround above; wrong roles for a form field; depends on a Preview API |
| Move to filterable `Select` | Trigger, value, items, form inputs come from `Select`; the Cascader keeps the tree, levels and deep search | Correct roles (listbox and option); selection, `Select.Value` and forms built in; same button-and-popup shape as today; shares the filter internals with `Menu` | Wait for a release (or use a pkg.pr.new canary); Preview API; multiple selection inside a filterable `Select` needs checking |
| Move to `Combobox` | The input becomes the trigger; selection and chips come from `Combobox` | Highlighted value and `Status` built in; chips for multiple selection; the same engine as the palette's `Autocomplete`, so drill-in-place could share one implementation | A different interaction: the field is an input, not a button, which changes how the Cascader looks and behaves in forms |

**Recommendation.** Don't ship a move yet. Prototype the Cascader on filterable `Select` now on the `base-ui-next` branch (see [Trying unreleased Base UI](#trying-unreleased-base-ui)), because it matches the Cascader's shape and should remove most of the workarounds; ship the move once `Select` filtering is in a release. Meanwhile, write the level logic (stack, back, heading, per-level query, deep search with paths) once in a server-safe helper that both the Cascader and `Command` use. That way the move later changes the Base UI parts underneath, not the drill-in-place behavior users see.

**The 1.9.0 workarounds to recheck after upgrading.** Recent `master` changes touch the Cascader's areas: `Menu.RadioGroup` takes a generic value type (#6103), the filter input's keyboard modality resets on reopen (#6401), combobox and autocomplete input labels stay exposed while open (#6317), and Space and Left/Right are handled from the input text in menus and comboboxes (#5997). After the next release, recheck the type assertion on the row kinds and the arrow-key handling in `Cascader.Search`.

### Trying unreleased Base UI

Base UI publishes every `master` commit to pkg.pr.new. The `base-ui-next` branch points the root catalog's `@base-ui/react` and `@base-ui/utils` at commit `c89b31306` (2026-12-04), so the Cascader rebuild on filterable `Select`, the `Menu.RadioGroup` changes and other fixes can land there before Base UI releases them. Both packages move together, because the canary depends on the same commit's utils. When the release ships, the branch switches the catalog to it and merges.

- The upgrade needed one fix: `Menu.RadioGroup` now infers its value type from `onValueChange`, so the Cascader types the value as `string | null`.
- `@erbium-ui/react` keeps the peer range `^1.9.0`, and the `packages/ui` registry names `@base-ui/react` without a version.
- The showcase registry build copies catalog versions into `packages/showcase/public/r`, and the pre-commit hook rebuilds it whenever the root `package.json` is committed. On `base-ui-next` that output carries the canary URL. Switching the catalog to the release regenerates it; check `packages/showcase/public/r` for `pkg.pr.new` before merging.
- To move to a newer commit, replace the hash in both catalog entries and run `vp install`.

### Where Erbium is today

- `Command` is Base UI `Autocomplete` rendered inline and open, so filtering, highlight, keyboard navigation and ARIA come from Base UI. Groups and collections come from an `items` tree.
- `CommandShortcut` only labels a key; nothing fires it (open item in `todo/12-keyboard-shortcuts.md`).
- The docs shell registers `Mod+K` to open and registers it again inside the dialog to close, because the dialog suspends page hotkeys.
- No pages, no async state part, no context, no recents, no AI path, no secondary actions.
- The Cascader already solved drill-in-place: a level stack, a back row, the level name as a heading, and search inside a level. The palette should share that interaction model (see the nested-pickers decision).

## Design space

Each axis lists the options and a first recommendation. Recommendations are for discussion.

### 1. Where commands come from

| Option | Pros | Cons |
| --- | --- | --- |
| A. JSX items only (cmdk, today's `Command`) | Full rendering control | AI, hotkeys, cheat sheet and search cannot see commands that are not mounted |
| B. Data registry only (better-cmdk `actions`) | One source for palette, AI tools, hotkeys, docs | Item shapes grow edge cases |
| C. Registry for commands, providers for results, render slots for rows | Commands are data; dynamic results (docs, records, people) come from search providers; rows stay JSX | Two concepts to learn |

**Recommend C.** A command is a stable, typed object registered from anywhere (route, feature module, component) and removed on unmount. A provider answers a query asynchronously (search records, docs, files). The UI renders both through the same `Item` parts. The registry is the contract shared with AI and hotkeys; rendering stays compositional.

### 2. The command model

Fields to settle:

- `id` (stable, also the app-hotkey ID and AI tool name), `title`, `description` (one sentence written for people and models), `keywords`, `group`, `icon`.
- `hotkey`: an app-hotkey ID, so the binding, its rebinding and its label come from TanStack Hotkeys.
- `when` / `enabled`: availability from context (route, selection, permissions, feature flags), evaluated at open and on context change.
- One outcome per command: `run(args, ctx)`, `href` (navigation), or `children` (opens a page). `run` returns a promise; the palette shows pending, success and failure.
- `input`: a Standard Schema (Zod) for arguments. The palette turns it into steps; AI uses it as the tool's input schema. One schema, two callers.
- `risk`: `read`, `write` or `destructive`. Drives confirmation in the palette and approval for AI.
- `keepOpen`: whether the palette stays open after running (toggles, bulk edits).
- `secondaryActions`: commands bound to the highlighted item (copy link, open in new tab, pin).
- Optional `undo` for reversible commands, shown in the resulting toast.

### 3. Levels (multi-level navigation)

| Question | Options | Recommendation |
| --- | --- | --- |
| How a level opens | Submenu flyout; replace list in place | In place, like the Cascader |
| What a level is | A static child list; a provider (async); an argument step | All three, one `Page` concept |
| Where the path shows | Back row; heading; breadcrumb chips in the input row | Chips in the input row plus a level heading; the chips are buttons. If the input becomes a token input (axis 4), the level path and arguments are tokens in the same value |
| Leaving a level | Back row; `Backspace` in an empty input; `Escape` | All three. Decided: `Escape` pops one level, then closes at the root |
| Query per level | Shared; per level, restored on back | Per level, restored with highlight on back |
| Search depth | Only the current level; deep search with path labels | Root search includes deep matches with a path (`Settings › Theme › Dark`), ranked below direct matches; inside a level, search that level |
| Entering mid-way | Always root; open at a page | `open({ page, args })`, so a row's "…" menu or a hotkey can open the palette at "Assign to…" with the record already chosen |

### 4. Arguments and multi-step commands

Two ways to fill arguments:

| Option | Pros | Cons |
| --- | --- | --- |
| A. Palette steps | Deterministic, fast, works offline and without AI cost | Each argument type needs a step UI |
| B. Ask the model (better-cmdk) | No step UI; handles free-form requests | Slow, costs a request, needs AI enabled, less predictable |
| C. Steps by default, model when the query already says more than a title | Best of both | Two paths to test |

**Recommend C.** A command with `input` becomes a short wizard inside the palette: each missing argument is a page. Enum and reference arguments are pickers (a page backed by a provider). Strings and numbers use the input itself with a prompt placeholder and validation. Booleans and dates use inline controls. A final confirmation row appears for `destructive` risk. Arguments already known from context or typed inline (`assign @maria`) are skipped. The same steps render when AI proposes a command with partial arguments, so the user can complete or correct them.

Inline arguments need a token input rather than a plain text input. coss's composer shows the shape: a structured value of text and tokens, triggers per character with their own items and loading status, and tokens rendered as chips. An input built that way can hold `Assign` › `@maria` › `#ENG-12` as tokens, and the same value can be sent to AI with the tokens as resolved IDs instead of text to reparse.

Decided: the first iteration uses a plain input and collects arguments stepwise. Inline tokens arrive with the planned composer primitive on Tiptap. To keep that door open, the palette reads only a query string and a "remove last" signal from its input, so the composer can replace the input later without changing the command model.

### 5. Search and ranking

- Base UI owns highlight and navigation; Base UI's filter only decides match or no match. The palette ranks and hands Base UI the result through `filteredItems`. See [Choosing the scorer](#choosing-the-scorer).
- Providers: debounced, abortable, each with its own loading, empty and error state, a result limit and a "Show all" row that opens the provider as a level.
- Prefix scopes: `>` commands, `@` people, `#` records, `?` help, `/` AI. Each prefix narrows to providers and shows as a chip. These match the composer's triggers (a character, its items and a status), so one trigger definition can serve the palette input and the chat input. Open: which prefixes, and whether they are configurable.
- Match highlighting in titles.
- Large lists: Base UI virtualization for providers that can return thousands of rows.

#### Choosing the scorer

A scorer answers two questions for each command: does it match the query, and how high should it rank? Base UI only answers the first. The candidates:

| Option | How it matches | Example: query `gtset` | Trade-off |
| --- | --- | --- | --- |
| Base UI `contains` only | The text contains the query, ignoring case, accents and punctuation | No match for "Go to settings" | Predictable, but no ranking and no abbreviations |
| Port cmdk's `command-score` (162 lines, MIT) | Fuzzy: letters in order, rewarding word starts and contiguous runs, penalizing gaps | Matches "**G**o **t**o **Set**tings" | Proven in many apps; scores keywords; can surface surprising matches; plain lowercase, so accents and some languages behave differently from Base UI |
| Our own tiers on `Intl.Collator` | Ordered tiers: exact title, title starts with, a word starts with, contains, keyword or alias, then letters in order at word starts | Matches in the last tier, below any literal match | Same accent and case rules as the rest of our components; easy to explain why a row ranked where it did; we write and test it |

On top of any of them, the palette adds boosts that do not depend on the text: recency, frequency, current page or selection, and pinned commands.

Recommendation, to confirm: our own tiers in `core.ts`, using `Intl.Collator` comparisons the way Base UI's `useFilter` does. Tiers make ranking explainable and testable, and match the accent handling users already get in Select, Combobox and Menu search. `command-score` stays the reference for the "letters in order" tier. If the tiers feel weak in testing, swap that tier for a port of `command-score` without changing the API.

### 6. Context

- Contextual commands (for the current route, selection or focused entity) rank first under a "Current page" or entity-named group.
- Context is a value the app passes (`context={{ route, selection }}`) or registers with a hook; commands read it in `when` and `run`.
- Recents and pins on the empty root; frequency boosts in search. Storage is an adapter the app provides (local storage, user settings, server).

### 7. Keyboard (TanStack Hotkeys)

Principles: Base UI keeps arrow keys, `Home`/`End`, `Enter` and typeahead (upstream owns behavior). Everything else goes through TanStack Hotkeys so scopes, hints, cheat sheets and rebinding work like the rest of the system.

| Binding | Where | Behavior |
| --- | --- | --- |
| `palette.open` (default `Mod+K`) | Global app hotkey | Toggle the palette; registered inside the palette's scope too, so the same key closes it (replaces the docs shell's two registrations) |
| Command hotkeys | Global, from the registry | Run the command without opening the palette; shown in the row through `Kbd`; sequences like `G I` allowed |
| `Mod+Enter` | Palette scope | Ask AI with the current query |
| `Tab` / `Shift+Tab` | Palette scope | Open the highlighted item's level / go back (open: or autocomplete the title, as Raycast does) |
| `Backspace` in empty input | Palette scope | Pop one level or remove the last chip |
| `Alt+Enter` on a row | Palette scope | Open the highlighted item's secondary actions (Raycast pattern). `Mod+K` is taken by the toggle |
| `Ctrl+N` / `Ctrl+P` | Palette scope | Next / previous, mapped to Base UI's highlight |
| `Mod+1…9` | Palette scope | Run the nth pinned item (optional) |

Things to verify: Base UI stops propagation for keys it handles; palette-scope hotkeys need `ignoreInputs: false` because focus sits in the input; `requireReset` on toggles; RTL leaves `Tab`/`Shift+Tab` alone but flips the back icon and chip order. The cheat sheet is a palette page built from `useAppHotkeyList`, and rebinding is a page built on `useHotkeyRecorder`.

### 8. Modes and AI

Four levels of AI integration, each a superset of the previous:

1. **Ask AI fallback.** An "Ask AI about '…'" row is always last (first when nothing matches). `Mod+Enter` jumps to it. The query becomes the first message. Following coss, the input row also carries an "Ask AI" button with its key hint, and the empty state offers to ask about the query.
2. **Answers in results.** A short streamed answer card above the results for question-like queries. Open: when to trigger it, given cost.
3. **Natural-language commands.** The registry is exported as TanStack AI client tools (`id` → name, `description`, `input` → schema). The model proposes one command with arguments; the palette shows it as a highlighted row or as the argument pages, prefilled. The user confirms with `Enter`. Nothing runs without the palette's own confirmation rules.
4. **Agentic runs.** The model chains several commands. Each `write` or `destructive` call goes through tool approval (`needsApproval`), progress shows with the `Trace` block, and results can be undone where commands support it.

A single answer with sources (coss's Cal.com example) is the smallest useful AI view, but it is a dead end once the user asks a follow-up. Recommend one model for both: the AI view is always a conversation, and a one-question answer is just a conversation with one turn.

Chat inside the palette is a level, not a separate dialog: the transcript uses `MessageScrollerViewport`, `Message`, `Bubble` and `StreamingResponse`; status values are TanStack AI's. "Continue in chat" moves the conversation to the app's chat route. History is the app's (the website persists chats already); the palette lists recent chats as a provider.

Safety requirements regardless of level: AI can only call registered commands; it calls them through the same `run` with the user's permissions; `when` is re-checked at call time; `destructive` always asks; every AI-run command is visible in the transcript.

### 9. Surfaces

- Dialog (centered, today), inline (a page or panel), anchored popover (from a button), and a bottom drawer on phones (`todo/08-responsive-overlays.md`).
- Components own no surface: the palette parts render in whatever surface the consumer supplies, as `Command` does today with its `in-data-[slot=…]` rules.
- Mobile: keyboard-last opening and large rows. The phone drawer uses Base UI `Drawer.VirtualKeyboardProvider` for keyboard insets and `Drawer.SwipeArea` if the app wants swipe-to-open; neither belongs to the palette itself.
- Height: the dialog keeps a stable top edge while results change, so the input never jumps; levels can animate in place using the list motion engine.

### 10. Accessibility

- Combobox semantics from Base UI. Level changes announce the new heading; the result count is announced politely after the query settles; loading and errors are announced once.
- Rows expose `aria-keyshortcuts` from `useFormatForAria`.
- Focus returns to the opener on close; to the parent row on back.
- Chips are reachable and removable by keyboard.

## Layering

| Layer | Package | Contents |
| --- | --- | --- |
| Core | `@erbium-ui/react/command` `core.ts` | Command and page types, registry, ranking and boosts, page-stack reducer (shared with the Cascader), argument steps from a schema, recents and frequency math. Server-safe, no React |
| Headless parts | same, `parts.tsx` | A root-level provider for the app's one registry; `Root`, `Input`, `Chips`, `List`, `Group`, `Item`, `Page`, `Back`, `Loading`, `Empty`, `Error`, `SecondaryActions`, `AskAi`; hooks to open the palette, register commands and providers, and select state. Built on Base UI `Autocomplete`; hotkeys through TanStack Hotkeys. Names to be shaped with the API |
| AI adapter | same package or a subpath | `commandsToTools(registry)` producing TanStack AI client tool definitions, plus approval wiring by `risk` |
| Styled parts | `packages/ui/src/components/command.tsx` | Classes, `data-slot`, skeleton hints; keeps today's `Command*` parts working on top of the new primitive |
| Block | `packages/ui/src/blocks/command-palette.tsx` | Dialog or drawer, levels, Ask AI, chat level with the chat components, cheat-sheet and recents pages |

Decided: one primitive. A plain searchable list in a popover is `Command` with one level and no registry commands.

## Requirements (first iteration)

Priorities: **Must** for the first release, **Should** for the release after, **Could** later.

### Headless

| ID | Requirement | Priority |
| --- | --- | --- |
| H1 | Commands are data objects registered from anywhere and removed on unmount; IDs are stable | Must |
| H2 | A command runs, navigates, or opens a level; `run` may be async and reports pending, success and failure | Must |
| H3 | Levels drill in place with a stack, per-level query and highlight, and back by row, `Backspace` and `Escape` | Must |
| H4 | `open({ page, args })` opens at any level with arguments filled | Must |
| H5 | `when` and `enabled` read app-supplied context; unavailable commands are hidden, disabled ones explain why | Must |
| H6 | Async providers with debounce, abort, and per-provider loading, empty and error states | Must |
| H7 | Ranking in `core.ts`: fuzzy match, keywords, recency and context boosts; deep matches with paths at the root | Must |
| H8 | Commands with an input schema collect arguments as steps; known arguments are skipped | Should |
| H9 | Risk levels with confirmation for `destructive` | Must |
| H10 | Secondary actions for the highlighted row | Should |
| H11 | Recents, pins and frequency through a storage adapter | Should |
| H12 | Prefix scopes | Could |
| H13 | Inline argument parsing, through the future composer primitive | Later |
| H14 | State selector hook for custom UI | Must |
| H15 | Server render: the root level renders on the server without hydration mismatches | Must |

### Keyboard

| ID | Requirement | Priority |
| --- | --- | --- |
| K1 | All palette shortcuts register through TanStack Hotkeys inside the palette's scope; page hotkeys stay suspended while it is open | Must |
| K2 | `palette.open` is an app hotkey that both opens and closes | Must |
| K3 | A command's `hotkey` is an app-hotkey ID; it runs the command globally and labels the row | Must |
| K4 | `Mod+Enter` asks AI; `Tab` enters a level; `Backspace` in an empty input and `Escape` pop a level; `Escape` at the root closes; `Alt+Enter` opens secondary actions; `Ctrl+N/P` move | Must |
| K5 | A shortcuts page lists every app hotkey, including unmounted ones | Should |
| K6 | Rebinding from the palette with the recorder, persisted through `customHotkeys` | Could |

### AI

| ID | Requirement | Priority |
| --- | --- | --- |
| A1 | An Ask AI row and `Mod+Enter` send the query to the app's chat | Must |
| A2 | Chat runs as a palette level using the existing chat components and TanStack AI status values | Must |
| A3 | The registry exports commands as TanStack AI client tools from `id`, `description` and `input` | Should |
| A4 | AI-proposed commands render as prefilled rows or argument steps that the user confirms | Should |
| A5 | AI calls go through `run` with re-checked `when`; `write` and `destructive` follow an approval policy | Must (when A3 ships) |
| A6 | "Continue in chat" moves the conversation to the app's chat route | Should |
| A7 | Inline answer card for questions | Could |
| A8 | Multi-step agent runs with progress and undo | Could |

### UI

| ID | Requirement | Priority |
| --- | --- | --- |
| U1 | Styled parts keep today's `Command*` API working | Must |
| U2 | Works in a dialog, inline, a popover, and a phone drawer; no surface of its own | Must |
| U3 | Stable input position while results and levels change; level transitions use our motion engine | Should |
| U4 | Breadcrumb chips, level heading, row with icon, title, path, description, hotkey | Must |
| U8 | A footer of key hints that follows the mode and level, built from the registered palette hotkeys | Should |
| U9 | Dialog trigger and handle parts, so any button can open the palette at a level without app state | Must |
| U5 | Loading uses skeleton rows sized like results; known commands render immediately | Must |
| U6 | RTL: chips, back icon and paths mirror | Must |
| U7 | Accessibility announcements for level, count, loading and errors | Must |

## Open questions

Questions 1, 2, 5, 6 and 10 of the first iteration are answered in [Decisions](#decisions).

1. Scorer: confirm our own tiers on `Intl.Collator`, or port `command-score` ([Choosing the scorer](#choosing-the-scorer)).
2. Cascader: confirm waiting for filterable `Select`, and sharing the level logic with `Command` now ([The Cascader and the palette's engine](#the-cascader-and-the-palettes-engine)).
3. Secondary actions on `Alt+Enter`: confirm.
4. Which AI level ships first: Ask AI fallback only, or natural-language commands too?
5. Who owns the approval policy: the command (`risk`) or the app (a policy function)?
6. Where does chat history live for the palette when the app has no chat route?

## Next steps

1. Agree on the command model, the page model and the layering (this document).
2. Shape the headless API: parts, hooks and types, with a short code sketch per scenario (navigate, toggle, assign with arguments, ask AI).
3. Extract the level logic into a shared helper and move the Cascader onto it, without changing its Base UI parts.
4. Prototype `Command` levels and the keyboard map in Storybook on Base UI `Autocomplete`.
5. Migrate the docs search and the website to the registry.
6. Add the AI adapter on the website's existing TanStack AI chat.
