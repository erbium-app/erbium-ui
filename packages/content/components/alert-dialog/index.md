---
title: "Alert Dialog"
description: "A confirmation dialog for important decisions."
---

## Usage

Use a modal dialog to interrupt the current task with important content that requires a response.

**Import:** `@erbium/ui/components/alert-dialog`

## Usage

```tsx
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@erbium/ui/components/alert-dialog"
import {{ Button }} from "@erbium/ui/components/button"
```

```tsx
<AlertDialog>
  <AlertDialogTrigger render={<Button variant="outline" />}>
    Show Dialog
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
      <AlertDialogDescription>
        This action cannot be undone. This will permanently delete your account
        from our servers.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <Button>Continue</Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

## Composition

Use the following composition to build an `AlertDialog`:

```text
AlertDialog
├── AlertDialogTrigger
└── AlertDialogContent
    ├── AlertDialogHeader
    │   ├── AlertDialogMedia
    │   ├── AlertDialogTitle
    │   └── AlertDialogDescription
    └── AlertDialogFooter
        ├── AlertDialogCancel
        └── Button
```

Put the confirming action in the footer as a [Button](/docs/components/button). `AlertDialogCancel` closes the dialog; the action closes it when its work is done.

## Async confirmation

When the action runs a request, control `open` and return the request's promise from the action's `onClick`. The button shows the spinner, and `onStateChange` tells the dialog the request is pending, so Escape and Cancel cannot close it underneath the request. On success, close the dialog and focus returns to the trigger. On failure, keep it open: the button shows the error, `onActionError` writes the reason into the dialog, and the action can be retried at once.

```tsx
<AlertDialog
  open={open}
  onOpenChange={(next) => {
    if (!pending) {
      setMessage("");
      setOpen(next);
    }
  }}
>
  <AlertDialogContent>
    {/* Header… */}
    {message && <p id={errorId}>{message}</p>}
    <AlertDialogFooter>
      <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
      <Button
        variant="error"
        aria-describedby={message ? errorId : undefined}
        onStateChange={(state) => setPending(state === "loading")}
        onActionError={() =>
          setMessage("Couldn’t delete the draft. Try again.")
        }
        onClick={async () => {
          setMessage("");
          await deleteDraft();
          setOpen(false);
        }}
      >
        Delete
      </Button>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

Block dismissal only for short work that cannot be cancelled. For a long request, give Cancel and Escape a real cancellation path: abort the request, then close. If it cannot be cancelled, let the dialog close and show the outcome outside it.

## Interaction ownership

Keep destructive-action confirmation controlled at the application boundary. Programmatic opening must restore focus to the actual opening control; do not force focus to an unrelated trigger. See the Dialog programmatic-opening story for the shared focus contract. While the alert dialog is open, the page's hotkeys pause, so a shortcut cannot run the action behind the confirmation; hotkeys registered inside `AlertDialogContent` keep working.

## Portal container

`AlertDialogContent` portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` to keep the dialog visible. Popups inside the dialog follow it. The backdrop and dialog still size to the viewport, so `container` is for fullscreen elements, not for keeping the dialog inside a smaller box.
