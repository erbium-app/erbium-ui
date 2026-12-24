---
title: "Tooltip"
description: "A label that shows on a long press."
---

The popup is not read by screen readers, because the trigger’s own name already says it. Give the trigger an `aria-label`.

Use the styled [Tooltip](/docs/native/components/tooltip) for Erbium’s design.

## Anatomy

```tsx
import { Tooltip } from "@erbium-ui/react-native/tooltip";

<Tooltip.Root>
  <Tooltip.Trigger />
  <Tooltip.Portal>
    <Tooltip.Positioner>
      <Tooltip.Popup />
    </Tooltip.Positioner>
  </Tooltip.Portal>
</Tooltip.Root>;
```
