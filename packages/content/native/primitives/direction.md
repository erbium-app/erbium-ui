---
title: "Direction"
description: "The reading direction for the primitives below."
---

`useDirection` returns the direction in force: the nearest provider’s, or the device’s.

Use the styled [Direction](/docs/native/components/direction) for Erbium’s design.

## Anatomy

```tsx
import { DirectionProvider } from "@erbium-ui/react-native/direction";

<DirectionProvider direction="rtl">
  <App />
</DirectionProvider>;
```
