---
title: "Meter"
description: "An amount within a known range."
---

Use the styled [Meter](/docs/native/components/meter) for Erbium’s design.

## Anatomy

```tsx
import { Meter } from "@erbium-ui/react-native/meter";

<Meter.Root value={40}>
  <Meter.Label />
  <Meter.Value />
  <Meter.Track>
    <Meter.Indicator />
  </Meter.Track>
</Meter.Root>;
```
