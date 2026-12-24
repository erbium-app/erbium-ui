---
title: "Slider"
description: "A number, or a range, picked by dragging."
---

Render one thumb for each value and give each its `index`. Screen readers raise and lower a thumb by a step.

Use the styled [Slider](/docs/native/components/slider) for Erbium’s design.

## Anatomy

```tsx
import { Slider } from "@erbium-ui/react-native/slider";

<Slider.Root defaultValue={40}>
  <Slider.Label />
  <Slider.Value />
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
      <Slider.Thumb />
    </Slider.Track>
  </Slider.Control>
</Slider.Root>;
```
