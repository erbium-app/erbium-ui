---
title: "Copy Button"
description: "Composable copy actions with stable, animated feedback."
---

## Usage

Import from `@erbium/ui/blocks/copy-button`. The default is a ghost icon button with copy, success, and failure feedback.

```tsx
<CopyButton value={command} aria-label="Copy installation command" />
```

The registry installs the block in your blocks directory with the shared clipboard hook and controller, Button, Menu and Toast dependencies.

## Labels

```tsx
<CopyButton value={code} size="sm" variant="outline">
  Copy code
</CopyButton>
```

Children are the label, shown after the copy icon. CopyButton drives [Button](/docs/components/button)'s `state` from the clipboard: a spinner while the value is fetched or written, then a check or the error icon in place of the label, so the button keeps its width. `successLabel` and `errorLabel` show beside those icons and are announced; they default to "Copied" and "Failed". Icon-only buttons show only the icon. Children automatically select a normal button size; icon-only defaults use the icon size.

```tsx
<CopyButton value={code} successLabel="Code copied!" errorLabel="Try again">
  Copy code
</CopyButton>
```

## Menus

A menu closes when a row is chosen, so a copy row reports its result in a toast instead. Use `CopyMenuItem` in place of a `MenuItem`; it shows the copy icon before its children and needs a `Toaster` mounted. `successLabel` and `errorLabel` set the toast titles.

```tsx
<MenuList>
  <CopyMenuItem value={link}>Copy link</CopyMenuItem>
</MenuList>
```

## Existing buttons

Place the action in `InputGroupAddon align="inline-end"` after the input. Pass the same value to the field and the copy action. Use `variant="embedded"` on the rendered button so the field provides the only surface.

```tsx
<InputGroup>
  <InputGroupInput aria-label="Profile URL" value={profileUrl} readOnly />
  <InputGroupAddon align="inline-end">
    <CopyButton
      aria-label="Copy profile URL"
      render={<InputGroupButton variant="embedded" size="icon-xs" />}
      value={profileUrl}
    />
  </InputGroupAddon>
</InputGroup>
```

For a display-only value, pair selectable text with a named CopyButton. Use the full string as the copy value even when the display is truncated.

Explicit props on the rendered element have precedence. Keep the rendered element a Button, or a component that forwards Button's props, such as `InputGroupButton`, and pass the ref on. A render callback receives copied, pending, status, and revision.

## Behavior

The shared controller synchronously blocks overlapping writes, including clicks before React rerenders. The button stays clickable while a result shows, so the value can be copied again at once. Each successful or failed attempt increments a revision to refresh feedback; the timeout starts when that attempt settles. Old timers and disposed operations cannot overwrite newer feedback.

`timeout` defaults to 2000 milliseconds; zero keeps confirmation visible. `onCopied` fires after a successful write and `onError` receives failures; without it, failures go to `reportError`. Empty strings are valid. Clipboard access requires a secure browser context. Consumer click handlers can cancel with preventDefault(). A disabled button cannot start copying.

`data-button-state` exposes the phase. Button's status announces the success and error labels, which can be translated. Provide a specific aria-label for icon-only buttons. Custom label text determines a labeled button's name unless overridden.

Code blocks own their active source text and supply it through value. Tooltips remain normal Base UI composition; CopyButton does not force a popup open after every click.

`hotkey` registers a shortcut that clicks the button, as it does on `Button`.

```tsx
<CopyButton value={url} hotkey="Mod+Shift+L" aria-label="Copy link" />
```

Inside this repository, the `erbium-controls/use-copy-button` lint rule rejects `<Icon name="copy" />` and direct clipboard writes, so every copy action goes through CopyButton or `useCopyToClipboard`.
