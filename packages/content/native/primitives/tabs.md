---
title: "Tabs"
description: "Panels that share one place, one at a time."
---

`Indicator` receives the position of the selected tab, so it can move there. `useTabsIndicator` returns the same numbers for an animation of your own.

Use the styled [Tabs](/docs/native/components/tabs) for Erbium’s design.

## Anatomy

```tsx
import { Tabs } from "@erbium-ui/react-native/tabs";

<Tabs.Root defaultValue="account">
  <Tabs.List>
    <Tabs.Tab value="account" />
    <Tabs.Indicator />
  </Tabs.List>
  <Tabs.Panel value="account" />
</Tabs.Root>;
```
