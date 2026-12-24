---
title: "Cascader"
description: "The value, levels and search of a tree of options, for a surface of your choice."
---

The primitive holds the value, the open level and the search. It has no popup of its own: the options open in what you wrap around them.

Use the styled [Cascader](/docs/native/components/cascader) for Erbium’s design.

## Anatomy

```tsx
import { Cascader } from "@erbium-ui/react-native/cascader";

<Cascader.Root items={items}>
  <Cascader.Trigger>
    <Cascader.Value />
  </Cascader.Trigger>

  <Cascader.Back />
  <Cascader.LevelLabel />
  <Cascader.Search />
  <Cascader.Empty />
  <Cascader.List>
    {(row) => (
      <Cascader.Item key={row.node.value} row={row}>
        <Cascader.ItemTrail />
        <Cascader.ItemCount />
        <Cascader.ItemIndicator />
      </Cascader.Item>
    )}
  </Cascader.List>
  <Cascader.Clear />
</Cascader.Root>;
```

`useCascaderPopup` returns `open` and `setOpen` for the surface, and `CascaderContext` carries the state into a portal. `useCascaderLevel` tells which level is open.
