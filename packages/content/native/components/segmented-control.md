---
title: "Segmented Control"
description: "Choose between a few related options shown side by side."
---

The element in `render` decides what the choice does. Use the unstyled parts from [`@erbium-ui/react-native`](/docs/native/primitives), so no second mark appears:

- A [`RadioGroup`](/docs/native/primitives/radio-group) with `Radio.Root` segments picks one value.
- A [`ToggleGroup`](/docs/native/primitives/toggle-group) with `Toggle` segments picks a mode that can be cleared.

Without `render`, a segment is a button. Set `active` on the current one, for example to move between screens. When each segment shows a panel, use [Tabs](/docs/native/components/tabs).

Put `value` and `onValueChange` on the rendered element, and `aria-label` on `SegmentedControl`. A segment is as wide as its label. To fill a row, give the control `w-full` and each segment `flex-1`.
