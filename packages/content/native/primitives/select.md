---
title: "Select"
description: "One choice, or several, from a list that opens."
---

`items` gives the trigger the label of a value before the list has opened.

Use the styled [Select](/docs/native/components/select) for Erbium’s design.

## Anatomy

```tsx
import { Select } from "@erbium-ui/react-native/select";

<Select.Root items={items}>
  <Select.Trigger>
    <Select.Value />
  </Select.Trigger>
  <Select.Portal>
    <Select.Backdrop />
    <Select.Positioner>
      <Select.Popup>
        <Select.Item value="berlin">
          <Select.ItemText />
          <Select.ItemIndicator />
        </Select.Item>
      </Select.Popup>
    </Select.Positioner>
  </Select.Portal>
</Select.Root>;
```
