---
title: "Cascader"
description: "Choose from a tree of options, one level at a time."
---

The levels open in a [Drawer](/docs/native/components/drawer), each in place of the one before. Give the root an `items` tree: a node with `children` opens a level, and one without is an option.

`CascaderSearch` finds options at any depth below the open level and leads back to the level above. Without a search, use `CascaderLevelHeader` for the way back. Android’s back button also leaves a level before it closes the drawer.
