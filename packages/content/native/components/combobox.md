---
title: "Combobox"
description: "Choose one or more options from a list that can be searched."
---

The field is a `ComboboxTrigger`. The search and the options open in a [Drawer](/docs/native/components/drawer), so `ComboboxInput` goes inside `ComboboxContent`, above the list. Name the drawer with an `aria-label`, or put a `DrawerHeader` with a `DrawerTitle` first.

Pass `items` as text, as objects with a `label`, or as groups with a list of `items`. The search ignores case and accents. For a search on a server, set `filter={null}` and update `items` from `onInputValueChange`.

With `multiple`, show the choices in `ComboboxChips` and open the list with `ComboboxChipsTrigger`. Every match is rendered, so give long lists a `limit`.

To let people write options of their own, use [`useTagCreation`](/docs/native/primitives/tag-creation) with an input in `ComboboxChips`.
