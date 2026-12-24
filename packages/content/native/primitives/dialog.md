---
title: "Dialog"
description: "A modal window over the app."
---

`Viewport` is the screen without its insets and the keyboard. Align the popup inside it. The rest of the app is hidden from screen readers while the dialog is open.

Use the styled [Dialog](/docs/native/components/dialog) for Erbium’s design.

## Anatomy

```tsx
import { Dialog } from "@erbium-ui/react-native/dialog";

<Dialog.Root>
  <Dialog.Trigger />
  <Dialog.Portal>
    <Dialog.Backdrop />
    <Dialog.Viewport>
      <Dialog.Popup>
        <Dialog.Title />
        <Dialog.Description />
        <Dialog.Close />
      </Dialog.Popup>
    </Dialog.Viewport>
  </Dialog.Portal>
</Dialog.Root>;
```
