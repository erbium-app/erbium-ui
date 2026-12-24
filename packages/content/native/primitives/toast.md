---
title: "Toast"
description: "Short messages above everything else."
---

`createToastManager` makes a manager you can call from anywhere. `useToastManager` returns the toasts to render, inside the provider.

Use the styled [Toast](/docs/native/components/toast) for Erbium’s design.

## Anatomy

```tsx
import { Toast } from "@erbium-ui/react-native/toast";

<Toast.Provider toastManager={toastManager}>
  <Toast.Portal>
    <Toast.Viewport>
      <Toast.Root toast={toast}>
        <Toast.Title />
        <Toast.Description />
        <Toast.Action />
        <Toast.Close />
      </Toast.Root>
    </Toast.Viewport>
  </Toast.Portal>
</Toast.Provider>;
```
