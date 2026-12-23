---
title: "Select"
description: "Choose an option from a dropdown list."
---

## Usage

Open a list of selectable options from a button trigger. Pass `searchable` to add a search field to a long list.

**Import:** `@erbium/ui/components/select`

## Usage

```tsx
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";
```

```tsx
const items = [
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
  { label: "System", value: "system" },
]

<Select items={items}>
  <SelectTrigger className="w-45">
    <SelectValue placeholder="Theme" />
  </SelectTrigger>
  <SelectContent>
    <SelectGroup>
      {items.map((item) => (
        <SelectItem key={item.value} value={item.value}>
          {item.label}
        </SelectItem>
      ))}
    </SelectGroup>
  </SelectContent>
</Select>
```

## Composition

Use the following composition to build a `Select`:

```text
Select
├── SelectTrigger
│   └── SelectValue
└── SelectContent
    ├── SelectGroup
    │   ├── SelectLabel
    │   ├── SelectItem
    │   └── SelectItem
    ├── SelectSeparator
    └── SelectGroup
        ├── SelectLabel
        ├── SelectItem
        └── SelectItem
```

## Current interaction contract

The root forwards Base UI's current props and event details. Let the primitive own focus, matching, and keyboard navigation instead of duplicating them in application handlers.

Multiple values accept readonly arrays. Select picks from a finite list through a button trigger. Pass `searchable` to filter a long list with a search field inside the popup; the trigger stays a button and the value stays one of the items. Use Combobox when the value itself is typed in an input, and searchable menus for actions.

Popup retention is explicit: `actionsRef` alone does not keep the popup mounted. Only call `details.preventUnmountOnClose()` in `onOpenChange` when the application owns delayed cleanup, then call `actionsRef.current?.unmount()` when that work completes. Let popups unmount normally by default; retaining every popup adds unnecessary lifetime and state.

## Choosing a component

| You need | Use |
| --- | --- |
| One or more values from a list, behind a button, with optional search | Select, with `searchable` for a long list |
| A value the person types, with suggestions | [Combobox](/docs/components/combobox), or [Autocomplete](/docs/components/autocomplete) for free text |
| Actions on an item, with optional search | [Menu](/docs/components/menu) |
| A command palette across the application | Command |

Do not build a value picker from a Combobox with a button trigger, a Popover around Command, or a menu of radio items. Select owns the selected value, the trigger label and the form value.

## Searchable

`searchable` wraps the select in Base UI's `Select.FilterProvider`. It changes what goes inside `SelectContent`: place the parts yourself, as in a searchable [Menu](/docs/components/menu), because the search field stays fixed above the scrolling list.

```tsx
import {
  Select,
  SelectContent,
  SelectEmpty,
  SelectItem,
  SelectList,
  SelectSearch,
  SelectTrigger,
  SelectValue,
} from "@erbium/ui/components/select";

<Select searchable items={countries}>
  <SelectTrigger className="w-60">
    <SelectValue placeholder="Select a country" />
  </SelectTrigger>
  <SelectContent>
    <SelectSearch aria-label="Filter countries" />
    <SelectEmpty>No countries found.</SelectEmpty>
    <SelectList>
      {countries.map((country) => (
        <SelectItem key={country.value} value={country.value}>
          {country.label}
        </SelectItem>
      ))}
    </SelectList>
  </SelectContent>
</Select>;
```

```text
Select searchable
├── SelectTrigger
│   └── SelectValue
└── SelectContent
    ├── SelectSearch
    ├── SelectEmpty
    └── SelectList
        ├── SelectGroup (optional)
        │   ├── SelectLabel
        │   └── SelectItem
        └── SelectItem
```

- Label the search with `aria-label`. Items match all of their text, including any part inside them; pass `label` on an item to match different text.
- A searchable select opens below its trigger. `alignItemWithTrigger` and the scroll arrows do not apply.
- Filtering an item out does not clear its selection, and the form still submits it. `SelectValue` reads labels from `items`, so give the root `items` for the trigger to keep showing a filtered-out selection.
- A single select closes on selection. The query resets when the popup closes.
- The first match is highlighted while you type. <kbd>Enter</kbd> selects the highlighted item and <kbd>Tab</kbd> closes the popup.
- A group with no matching items gets `hidden`, so a style that sets `display` on a group needs a `[hidden]` rule.

## Scrolling surfaces

Use the component's built-in scrolling list or content area. It uses the product's thin scrollbar, scroll-aware edge fade, and keyboard-aware viewport. The list keeps scroll padding at both edges, so the row Base UI scrolls into view lands clear of the fade and leaves room for its group label above it. Search headers stay outside the scrolling list. Do not put a second native overflow container around the list or swap in a thicker scrollbar. The available popup space constrains the list while the header keeps its shared responsive geometry.

## Portal container

`SelectContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the list visible. A list opened inside a popover or dialog already follows it, so only the outermost one needs this.
