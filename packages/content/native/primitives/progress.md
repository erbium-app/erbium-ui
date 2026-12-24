---
title: "Progress"
description: "How far a task has come."
---

`value={null}` means the end is not known.

Use the styled [Progress](/docs/native/components/progress) for Erbium’s design.

## Anatomy

```tsx
import { Progress } from "@erbium-ui/react-native/progress";

<Progress.Root value={40}>
  <Progress.Label />
  <Progress.Value />
  <Progress.Track>
    <Progress.Indicator />
  </Progress.Track>
</Progress.Root>;
```
