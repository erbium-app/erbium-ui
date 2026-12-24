---
title: "Popover"
description: "A popup beside what opened it."
---

The positioner keeps the popup on the screen and flips it to the side with room.

Use the styled [Popover](/docs/native/components/popover) for Erbium’s design.

## Anatomy

```tsx
import { Popover } from "@erbium-ui/react-native/popover";

<Popover.Root>
  <Popover.Trigger />
  <Popover.Portal>
    <Popover.Backdrop />
    <Popover.Positioner>
      <Popover.Popup>
        <Popover.Title />
        <Popover.Description />
        <Popover.Close />
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
</Popover.Root>;
```
