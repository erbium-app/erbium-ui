---
title: "Toggle Group"
description: "Toggles that share one value."
---

The value is always a list. With `multiple`, more than one toggle can be on.

Use the styled [Toggle Group](/docs/native/components/toggle-group) for Erbium’s design.

## Anatomy

```tsx
import { Toggle } from "@erbium-ui/react-native/toggle";
import { ToggleGroup } from "@erbium-ui/react-native/toggle-group";

<ToggleGroup defaultValue={["left"]}>
  <Toggle value="left" />
  <Toggle value="right" />
</ToggleGroup>;
```
