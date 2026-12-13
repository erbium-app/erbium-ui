---
title: "Multiple Selection"
story: Multiple
---

Use `multiple` with chips for multi-select behavior.

Each chip is a [Chip](/docs/components/chip), `tag-gray` by default; pass another tag colour, such as `tag-blue`, to tell tag families apart. A long label fades out just before the remove button, as a sidebar row's label fades before its actions, at 12rem or the field's width, whichever is narrower, and shows whole in a tooltip while cut. Set `removeVisibility="hover"` to reveal the close button on hover or focus, or `showRemove={false}` to omit it. Pass `removeLabel` for a localized button name. Change the cap with a `max-w-*` class on the chip.

The field wraps onto new rows as chips are added, up to three rows, then scrolls, so every chip stays reachable with the arrow keys. Set `[--combobox-chips-rows:5]` on `ComboboxChips` to change the cap.

```tsx
import {
  Combobox,
  ComboboxChip,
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
            <ComboboxChip key={item}>{item}</ComboboxChip>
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
