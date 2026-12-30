---
title: "Input Group"
description: "Combines inputs with addons and actions."
---

## Usage

Compose inputs with addons, buttons, and helper content.

**Import:** `@erbium/ui/components/input-group`

## Usage

```tsx
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupStatus,
  InputGroupText,
  InputGroupTextarea,
} from "@erbium/ui/components/input-group";
```

```tsx
<InputGroup>
  <InputGroupInput placeholder="Search..." />
  <InputGroupAddon>
    <SearchIcon />
  </InputGroupAddon>
</InputGroup>
```

## Composition

Use the following composition to build an `InputGroup`:

```text
InputGroup
├── InputGroupInput or InputGroupTextarea
├── InputGroupAddon
├── InputGroupButton
├── InputGroupStatus
└── InputGroupText
```

For proper focus management, place `InputGroupAddon` after `InputGroupInput` or `InputGroupTextarea` in the DOM. Use `align` to position it visually.

## Loading

Loading marks the group busy without disabling the input.

Spinners beside labels belong at the inline start: left in LTR and right in RTL. Inherit `dir` from the page or set it on a containing element. Loading APIs do not expose a spinner alignment option.

```tsx
<InputGroup loading>
  <InputGroupInput placeholder="Search..." />
</InputGroup>
```

## Status

`InputGroupStatus` shows the state of a check on what was typed, such as whether a username is free. Place it in an inline-end addon:

```tsx
<InputGroup>
  <InputGroupInput value={username} onValueChange={setUsername} />
  <InputGroupAddon align="inline-end">
    <InputGroupStatus status={status}>
      {status === "success" ? `${username} is available` : null}
    </InputGroupStatus>
  </InputGroupAddon>
</InputGroup>
```

`status` is `idle`, `loading`, `success` or `error`. Idle shows nothing and keeps the room, so the text does not move when an icon arrives. The icon is decorative: its children say the result to assistive technology, and are announced when they change. Leave them out for an error that a `FieldError` already announces.

Use `loading` on the group instead when results load for what was typed, as in a search.

## Copyable fields

Use [Copy Button](/docs/blocks/copy-button) in an inline-end addon. Render it as an `InputGroupButton` with `variant="embedded"` for a flush action that shares the field surface. Pass the current input value to the copy action and give the button a specific accessible name.

## Normalizing edits

Pass [`normalize`](/docs/components/input#normalizing-edits) to `InputGroupInput` and `InputGroupTextarea` to format text as the user types or pastes it.
