---
title: "Button"
description: "Triggers an action when pressed."
---

## Usage

Render a button or give another element the appearance of a button.

**Import:** `@erbium/ui/components/button`

## Usage

```tsx
import { Button } from "@erbium/ui/components/button";
```

```tsx
<Button variant="outline">Button</Button>
```

## Actions

Return a promise from `onClick` and the button shows its progress in place of the label: a spinner while the promise is pending, a check when it resolves and an error icon when it rejects. The label stays mounted underneath, so the button keeps its width. A click that returns nothing leaves the button as it is.

```tsx
<Button onClick={() => save()} successLabel="Saved">
  Save
</Button>
```

| State     | Shows                       | Returns to idle                |
| --------- | --------------------------- | ------------------------------ |
| `loading` | spinner; clicks are ignored | when the promise settles       |
| `success` | check and `successLabel`    | after `successDuration` (1.5s) |
| `error`   | error icon and `errorLabel` | after `errorDuration` (3s)     |

An `async` function always returns a promise. When something else shows the result, such as the router after a navigation or a toast, return nothing and handle the rejection yourself. For a destination, prefer `to` or `href`.

```tsx
<Button
  onClick={() => {
    void navigate({ to: "/projects" }).catch(reportError);
  }}
>
  Continue
</Button>
```

Pass `state` when the action's owner lives above the button, such as a request hook or a dialog. The button shows the phase as given and stays clickable on success; `onStateChange` asks for `"idle"` once a result has shown for its duration. When a TanStack Form owns submission, use `form.SubmitButton` from `@erbium/ui/components/form`, which drives `state` from the form.

### Errors

A rejected promise goes to `onActionError`. Without it, the button passes the reason to `reportError`, so global error handlers still see it. The button stays clickable in the error state so the action can be retried.

The button shows that the action failed; the reason is yours to show. Put it next to the button and point `aria-describedby` at it, or use a toast or an alert.

### Accessibility

The button keeps its idle label as its accessible name in every state. One polite status inside it announces "Loading", then the success or error label. Set `successLabel` and `errorLabel` to say what happened, such as "Saved" or "Not saved"; without them, screen readers hear "Success" or "Failed" and nothing is shown beside the icon. Labels are plain text, so what is shown and what is announced match. Icon buttons show only the icon and announce the label.

## Keyboard shortcuts

Pass `hotkey` to register a shortcut that clicks the button while it is mounted, enabled, and not busy. Clicking runs `onClick`, submits a form, or follows a rendered link, the same as a pointer press. The button sets `aria-keyshortcuts` while the shortcut can fire, and shows the shortcut in a badge above itself while the user holds one of the shortcut's modifiers (see `KbdHint` for placement). Place a `ButtonShortcut` inside to label the shortcut permanently instead; it reads the button's `hotkey` when it has none of its own.

```tsx
<Button hotkey="Mod+S" onClick={save}>
  Save
  <ButtonShortcut />
</Button>
```

The registration is named after `aria-label` or `title` for TanStack Hotkeys devtools and shortcut lists. While a modal dialog is open, shortcuts registered outside it pause, so a page button's shortcut cannot fire behind the dialog.

A disabled or busy button still keeps its `Ctrl` or `Cmd` shortcut from the browser, so `Mod+S` does not open the save dialog while the form saves. Editing shortcuts, such as `Mod+Z`, and keys without `Ctrl` or `Cmd` stay with the browser.

A disabled or busy button, a paused or suspended shortcut, and a sequence such as `["G", "H"]` set no `aria-keyshortcuts`. The attribute appears once the shortcut registers in the browser, so server-rendered HTML does not carry it. To turn a shortcut on and off, keep the `hotkey` prop and pass `undefined`; adding or removing the prop itself remounts the button.

## Cursor

Tailwind v4 [switched](https://tailwindcss.com/docs/upgrade-guide#buttons-use-the-default-cursor) from `cursor: pointer` to `cursor: default` for the button component.

To keep the `cursor: pointer` behavior, add `cursor-pointer` to your buttons.

You can also enable this during project setup with `npx shadcn@latest init --pointer`.

## Portal container

The `hotkey` hint portals to the document body, which is hidden while another element is fullscreen. Pass that element as `hotkeyContainer` to keep it visible.
