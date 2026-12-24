---
title: "Menu"
description: "A list of actions opened from a button."
---

Use the styled [Menu](/docs/native/components/menu) for Erbium’s design.

## Anatomy

```tsx
import { Menu } from "@erbium-ui/react-native/menu";

<Menu.Root>
  <Menu.Trigger />
  <Menu.Portal>
    <Menu.Backdrop />
    <Menu.Positioner>
      <Menu.Popup>
        <Menu.Item />
        <Menu.Separator />
        <Menu.CheckboxItem>
          <Menu.CheckboxItemIndicator />
        </Menu.CheckboxItem>
      </Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>;
```
