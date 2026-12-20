---
title: "Multiple Selection"
story: Multiple
---

Use `multiple` with chips for multi-select behavior.

Each selected value is a `ComboboxChip`, a [Chip](/docs/components/chip), `tag-gray` by default. Compose a `ChipLabel` and a `ComboboxChipRemove` inside; leave the button out for a value that stays. It takes the same `visibility` and `label` as `ChipRemove`.

The field wraps onto new rows as chips are added, up to three rows, then scrolls, so every chip stays reachable with the arrow keys. Set `[--combobox-chips-rows:5]` on `ComboboxChips` to change the cap.

```tsx
import { ChipLabel } from "@erbium/ui/components/chip";
import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from "@erbium/ui/components/combobox";
import * as React from "react";

const frameworks = ["TanStack Start", "SvelteKit", "Nuxt.js", "Remix", "Astro"];

export function ExampleComboboxMultiple() {
  const [value, setValue] = React.useState<string[]>([]);

  return (
    <Combobox
      items={frameworks}
      multiple
      value={value}
      onValueChange={setValue}
    >
      <ComboboxChips>
        <ComboboxValue>
          {value.map((item) => (
            <ComboboxChip key={item}>
              <ChipLabel>{item}</ChipLabel>
              <ComboboxChipRemove />
            </ComboboxChip>
          ))}
        </ComboboxValue>
        <ComboboxChipsInput placeholder="Add framework" />
      </ComboboxChips>
      <ComboboxContent>
        <ComboboxEmpty>No items found.</ComboboxEmpty>
        <ComboboxList>
          {(item) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
```

A combobox with multiple selection using `multiple` and `ComboboxChips`.
