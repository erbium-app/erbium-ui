---
title: "Segmented Control"
description: "Options side by side, with a mark that follows the active one."
---

`SegmentedControl.Item` renders another primitive and follows its state: a checked radio or a pressed toggle is active. Without `render`, set `active` yourself. Its `className` and `children` can be functions of `{ active, disabled }`.

`useSegmentedControlIndicator` returns where the active segment is, for a mark that slides.

Use the styled [Segmented Control](/docs/native/components/segmented-control) for Erbium’s design.

## Anatomy

```tsx
import { SegmentedControl } from "@erbium-ui/react-native/segmented-control";
import { Toggle } from "@erbium-ui/react-native/toggle";
import { ToggleGroup } from "@erbium-ui/react-native/toggle-group";

<SegmentedControl.Root render={<ToggleGroup defaultValue={["draw"]} />}>
  <SegmentedControl.Indicator />
  <SegmentedControl.Item render={<Toggle value="draw" />} />
  <SegmentedControl.Item render={<Toggle value="erase" />} />
</SegmentedControl.Root>;
```
