---
title: "Alert Dialog"
description: "A modal window that waits for an answer."
---

A press outside does not close it. The back button and the escape gesture do.

Use the styled [Alert Dialog](/docs/native/components/alert-dialog) for Erbium’s design.

## Anatomy

```tsx
import { AlertDialog } from "@erbium-ui/react-native/alert-dialog";

<AlertDialog.Root>
  <AlertDialog.Trigger />
  <AlertDialog.Portal>
    <AlertDialog.Backdrop />
    <AlertDialog.Viewport>
      <AlertDialog.Popup>
        <AlertDialog.Title />
        <AlertDialog.Description />
        <AlertDialog.Close />
      </AlertDialog.Popup>
    </AlertDialog.Viewport>
  </AlertDialog.Portal>
</AlertDialog.Root>;
```
