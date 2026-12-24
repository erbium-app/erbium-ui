---
title: "Use Copy To Clipboard"
description: "Shared clipboard behavior with pending protection and temporary feedback."
---

## Recommended usage

Use `CopyButton` from `@erbium/ui/blocks/copy-button` for a complete copy control. It drives the shared Button's loading, success and error feedback from this hook, including the announcements. In a menu, use `CopyMenuItem`.

```tsx
<CopyButton value={command} aria-label="Copy installation command" />
```

For a flush action inside a field, follow the [Copy Button composition](/docs/blocks/copy-button) with an embedded InputGroupButton. The Overview example shows how to use the hook directly when copying has no button of its own.

## Hook API

`CopyButton` owns the interaction, icon, labels, and announcements. Its underlying `useCopyToClipboard` hook is available from `@erbium/ui/hooks/use-copy-to-clipboard` for integrations that need clipboard state beyond the control. Use the block for copy actions rather than rebuilding a button around the hook.

```tsx
const { copyToClipboard, isCopied, isPending, error } = useCopyToClipboard({
  timeout: 2000,
  onCopy: () => console.info("Copy completed"),
  onError: (error) => reportError(error),
});
```

`copyToClipboard(value)` resolves to `true` once the text is copied and to `false` when it is not. `value` is a string, which may be empty, or a function that returns a promise of one, for text that has to be loaded first:

```tsx
await copyToClipboard(async () => await fetchInviteLink());
```

Loading the text counts as part of the copy: `isPending` covers it, and a failure is reported the same way. A call made while another is pending does nothing and resolves to `false`.

The hook also returns:

- `status`: `"idle"`, `"copied"`, or `"error"`. `isCopied` is `true` while it is `"copied"`.
- `isPending`: whether a copy is running. Earlier feedback stays until it settles.
- `error`: what the last copy failed with, or `null`.
- `revision`: a number that goes up after every attempt. Use it as a `key` to announce or animate a repeated copy.
- `reset()`: clears the feedback and ignores a copy that is still running, for example when the value changes.

Feedback clears after `timeout` milliseconds, 2000 by default. With `timeout: 0` it stays until the next copy or `reset()`. Unmounting cancels the timer.

The block supplies an accessible name, the copy icon, and Button's feedback and status. Clipboard access requires a secure browser context. Unsupported access is reported through `error` and `onError`.

## Plain JavaScript

A React hook requires React. Code outside React can use `createCopyToClipboard` from `@erbium/ui/lib/copy-to-clipboard`, the same controller that powers this hook, so there is one clipboard implementation for both.

Call its `dispose` when the owner goes away.

Registry installation of the hook includes the shared controller. Installing CopyButton includes both automatically.
