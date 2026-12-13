---
title: "Stateful Button"
description: "A button with loading, success and error feedback."
---

## Usage

Shows loading, success and error feedback for an async action. Return a promise from `onClick`: the button shows a spinner while it is pending, a check when it resolves and an error icon when it rejects, each in place of the label so the button keeps its width. When a TanStack Form owns submission, use `form.SubmitButton` from `@erbium/ui/components/form`, which drives `state` from the form. Import from `@erbium/ui/components/stateful-button`.

| State     | Shows                       | Returns to idle                |
| --------- | --------------------------- | ------------------------------ |
| `loading` | spinner; clicks are ignored | when the promise settles       |
| `success` | check and `successLabel`    | after `successDuration` (1.5s) |
| `error`   | error icon and `errorLabel` | after `errorDuration` (3s)     |

Pass `state` to drive the button yourself, such as from a request hook; `onStateChange` reports the return to idle.

## Errors

A rejected `onClick` goes to `onError`. Without `onError`, the button passes it to `reportError`, so global error handlers still see it. The button stays clickable in the error state so the action can be retried.

The button shows that the action failed; the reason is yours to show. Put it next to the button and point `aria-describedby` at it, or use a toast or an alert.

## Accessibility

The button keeps its idle label as its accessible name in every state. One polite live region inside it announces "Loading", then the success or error label. Set `successLabel` and `errorLabel` to say what happened, such as "Saved" or "Not saved"; without them, screen readers hear "Success" or "Failed" and nothing is shown beside the icon.
