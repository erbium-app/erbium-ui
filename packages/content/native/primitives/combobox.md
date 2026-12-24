---
title: "Combobox"
description: "The value, search and options of a picker, for a surface of your choice."
---

The primitive holds the value and the search text, finds the matches and tells screen readers what is chosen. It has no popup of its own: the list opens in what you wrap around it.

Use the styled [Combobox](/docs/native/components/combobox) for Erbium’s design.

## Anatomy

```tsx
import { Combobox } from "@erbium-ui/react-native/combobox";

<Combobox.Root>
  <Combobox.Trigger>
    <Combobox.Value />
  </Combobox.Trigger>
  <Combobox.Clear />

  <Combobox.Input />
  <Combobox.Status />
  <Combobox.Empty />
  <Combobox.List>
    <Combobox.Group>
      <Combobox.GroupLabel />
      <Combobox.Item>
        <Combobox.ItemIndicator />
      </Combobox.Item>
    </Combobox.Group>
  </Combobox.List>
</Combobox.Root>;
```

`Combobox.Chip` and `Combobox.ChipRemove` show the choices of a combobox with `multiple`.

## Connect a surface

`useComboboxPopup` returns `open` and `setOpen`. A surface in a portal also needs `ComboboxContext`, which carries the state there.

```tsx
import {
  Combobox,
  ComboboxContext,
  useComboboxPopup,
} from "@erbium-ui/react-native/combobox";
import { Dialog } from "@erbium-ui/react-native/dialog";
import type { ReactNode } from "react";

const Surface = ({ children }: { children: ReactNode }) => {
  const { open, setOpen } = useComboboxPopup();

  return (
    <Dialog.Root
      onOpenChange={(next, { reason }) => setOpen(next, reason)}
      open={open}
    >
      <Dialog.Portal contexts={[ComboboxContext]}>
        <Dialog.Popup>{children}</Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
```

## Matches

`Combobox.List` and `Combobox.Collection` take a function that renders each match. `useComboboxItems` returns the matches, for a list that renders only the rows on screen.
