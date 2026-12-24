---
title: "Autocomplete"
description: "Text with suggestions, for a surface of your choice."
---

The value is the text itself. The parts are those of the [Combobox](/docs/native/primitives/combobox) primitive, without the chips and the item indicator.

Use the styled [Autocomplete](/docs/native/components/autocomplete) for Erbium’s design.

## Anatomy

```tsx
import { Autocomplete } from "@erbium-ui/react-native/autocomplete";

<Autocomplete.Root>
  <Autocomplete.Trigger>
    <Autocomplete.Value />
  </Autocomplete.Trigger>

  <Autocomplete.Input />
  <Autocomplete.Empty />
  <Autocomplete.List>
    <Autocomplete.Item />
  </Autocomplete.List>
</Autocomplete.Root>;
```

`useAutocompletePopup` and `AutocompleteContext` connect the surface, as in a combobox. `Autocomplete.Item` runs `onSelect` for a press and for the keyboard’s return key. With `autoHighlight`, that key picks the first match; otherwise it accepts the text.
