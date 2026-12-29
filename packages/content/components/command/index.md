---
title: "Command"
description: "Searchable commands and quick actions."
---

**Import:** `@erbium/ui/components/command`

Command composes Base UI Autocomplete in inline mode. Place it in a `CommandDialogPanel` for a palette that Mod+K opens. It highlights the first match, keeps keyboard focus in the search input, and supports pointer and Enter activation through `onClick`.

## Usage

```tsx
import {
  Command,
  CommandDialog,
  CommandDialogPanel,
  CommandDialogShortcut,
  CommandDialogTrigger,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandCollection,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@erbium/ui/components/command";

const actions = [
  { value: "calendar", label: "Calendar" },
  { value: "settings", label: "Settings" },
];

<Command items={actions}>
  <CommandInput aria-label="Search commands" placeholder="Search commands..." />
  <CommandEmpty>No results found.</CommandEmpty>
  <CommandList>
    {(action: (typeof actions)[number]) => (
      <CommandItem
        key={action.value}
        value={action}
        onClick={() => runAction(action.value)}
      >
        {action.label}
      </CommandItem>
    )}
  </CommandList>
</Command>;
```

Supply `items` and render the filtered results using the list callback. Objects with a `label` are searchable by that label; use `itemToStringValue` for other shapes. For grouped results, pass an array of `{ label, items }`, render each group with `CommandGroup items={group.items}`, and place `CommandGroupLabel` and `CommandCollection` inside it. Render items using the collection callback. Keep `CommandEmpty` outside the list so it can appear when the list has no results. Base UI keeps its status element mounted even when results exist; apply spacing only when it contains the empty-state message (`not-empty:py-6`).

## Dialog and actions

`CommandDialog` is the palette. It keeps the open state and the shortcut, so the app writes neither. Inside it, `CommandDialogTrigger` opens the palette and `CommandDialogPanel` shows it, as `DialogTrigger` and `DialogPanel` do for a dialog:

```tsx
<CommandDialog>
  <CommandDialogTrigger render={<Button variant="outline" />}>
    Search…
    <CommandDialogShortcut />
  </CommandDialogTrigger>
  <CommandDialogPanel title="Search" description="Find a page or a command.">
    <Command items={actions}>…</Command>
  </CommandDialogPanel>
</CommandDialog>
```

- **Shortcut**: Mod+K opens the palette and closes it again. Pass another binding as `hotkey`, or `hotkey={null}` for none. Each palette is its own [TanStack Hotkeys scope](https://tanstack.com/hotkeys/latest/docs/framework/react/guides/hotkeys-provider-and-scopes), so when palettes share a shortcut only one opens: a palette inside another wins, and among siblings the one mounted last.
- **Trigger**: unstyled, like `DialogTrigger`; give it a `render` and compose its contents. `CommandDialogShortcut` shows the palette's shortcut and renders nothing when it has none. The trigger can sit anywhere inside `CommandDialog`, so wrap the app's frame to open the palette from its sidebar.
- **Items**: an item closes the palette after its `onClick` runs. Call `event.preventDefault()` to keep it open.
- **Labels**: the panel's `title` and `description` label the dialog for assistive technology.

`open` and `onOpenChange` on `CommandDialog` control it from outside when needed. `CommandShortcut` displays a shortcut; it does not register one.

## Filtering and migration

`value` and `onValueChange` on Command control the search query. Items match when every word typed appears in them, in any order, ignoring case, accents and punctuation, and the words are highlighted in the rows. Use `filter` for custom matching or `filteredItems` for externally filtered and asynchronous results. Provide an accessible label on CommandInput. Disabled items are excluded from activation.

The previous command API used implicit filtering of JSX children. Migrate to explicit item data and filtered collection callbacks, replace group `heading` with CommandGroupLabel, and replace item `onSelect` with `onClick`. For a persistent selected value, use the Combobox component rather than a command action list.

## Results inside a page

To show where a match is, list it under what it belongs to: make each page a group, render its row, then its matches in [`SubItems`](/docs/components/sub-item). A `CommandItem` stays an ordinary option there, so the arrow keys and Enter work as before. Choose the matches yourself and pass `filter={null}`, since a page has to stay while only something on it matches.

```tsx
<SubItems aria-label={`On ${page.title}`}>
  {matches.map((match) => (
    <SubItem key={match.id} render={<CommandItem value={match} />}>
      {match.title}
    </SubItem>
  ))}
</SubItems>
```

## Current interaction contract

The root forwards Base UI's current props and event details. Let the primitive own focus, matching, and keyboard navigation instead of duplicating them in application handlers.

Command keeps its opinionated inline/open behavior and automatic highlighting. Its input remains a flush search header separated from the list. For asynchronous results, withhold stale items, cancel obsolete requests, and use `filter={null}` for results filtered upstream. The AsyncResults story demonstrates this with a local request simulation.

`onItemHighlighted(item, details)` can drive a contextual preview. The originating event is available in `details.event`; pointer interactions can report MouseEvent or PointerEvent, while typing can report the reason `none`. Do not assume highlighting means selection.

## Scrolling surfaces

Use the component's built-in scrolling list or content area. It uses the product's thin scrollbar, scroll-aware edge fade, and keyboard-aware viewport. Search headers stay outside the scrolling list. Do not put a second native overflow container around the list or swap in a thicker scrollbar. The available popup space constrains the list while the header keeps its shared responsive geometry.

CommandDialogPanel owns the modal surface; CommandInput owns its flush search header and separator; CommandList owns result padding and scrolling. Place Command directly inside CommandDialogPanel. Do not wrap it in DialogContent or add panel padding: that creates duplicate spacing and scroll containers.

## Portal container

`CommandDialogPanel` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the dialog visible. Popups inside the dialog follow it. The backdrop and dialog still size to the viewport, so `container` is for fullscreen elements, not for keeping the dialog inside a smaller box.
