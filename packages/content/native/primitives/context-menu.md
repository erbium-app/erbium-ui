---
title: "Context Menu"
description: "A menu that opens at the finger on a long press."
---

The trigger also offers the menu as an accessibility action. Its items are the ones of [Menu](/docs/native/primitives/menu).

Use the styled [Context Menu](/docs/native/components/context-menu) for Erbium’s design.

## Anatomy

```tsx
import { ContextMenu } from "@erbium-ui/react-native/context-menu";

<ContextMenu.Root>
  <ContextMenu.Trigger />
  <ContextMenu.Portal>
    <ContextMenu.Positioner>
      <ContextMenu.Popup>
        <ContextMenu.Item />
      </ContextMenu.Popup>
    </ContextMenu.Positioner>
  </ContextMenu.Portal>
</ContextMenu.Root>;
```
