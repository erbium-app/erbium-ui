---
title: "Tag Creation"
description: "Headless tag creation for a multiple combobox: delimiters, pasted lists, rules, and announcements."
---

`useTagCreation` turns text typed into a multiple Base UI combobox into tags. A delimiter or Enter finishes a tag, a pasted list adds one tag per item, and every candidate is normalized and checked before it is added. The combobox keeps everything else: the chips, their keyboard, removal, suggestions, the form value, and Field integration.

Use [styled Combobox tags](/docs/components/combobox#tags) for Erbium's chips field.

**Import:** `@erbium-ui/react/tag-creation`

## Anatomy

Spread `rootProps` on the combobox root and `inputProps` on its input. Render the announcement in a polite live region.

```tsx
import { Combobox } from "@base-ui/react/combobox";
import { useTagCreation } from "@erbium-ui/react/tag-creation";

const tags = useTagCreation({ delimiters: [",", " "], max: 5 });

<Combobox.Root multiple {...tags.rootProps}>
  <Combobox.Chips>
    {tags.value.map((tag) => (
      <Combobox.Chip key={tag}>
        {tag}
        <Combobox.ChipRemove aria-label={`Remove ${tag}`} />
      </Combobox.Chip>
    ))}
    <Combobox.Input aria-label="Tags" {...tags.inputProps} />
  </Combobox.Chips>
</Combobox.Root>;

<output aria-live="polite">{tags.announcement}</output>;
```

Add `items` and the combobox popup parts for suggestions. Enter picks the highlighted suggestion when there is one and adds the typed text otherwise.

## API

### useTagCreation

| Option | Type | Description |
| --- | --- | --- |
| `value` | `readonly string[]` | The tags. Controlled. |
| `defaultValue` | `readonly string[]` | The tags when uncontrolled. |
| `onValueChange` | `(value: string[], details: TagChangeDetails) => void` | Called before the tags change. `details.added` and `details.removed` list what changes, `details.reason` says why, and `details.cancel()` keeps the current tags. |
| `inputValue` | `string` | The unfinished text. Controlled. |
| `defaultInputValue` | `string` | The unfinished text when uncontrolled. |
| `onInputValueChange` | `(inputValue: string) => void` | Called when the unfinished text changes. |
| `delimiters` | `readonly string[]` | What ends a tag as it is typed. Defaults to `[","]`. Pasted text also splits on line breaks and tabs. |
| `max` | `number` | The most tags the value holds. |
| `allowDuplicates` | `boolean` | Keeps a tag that is already in the value. |
| `normalize` | `(text: string) => string` | Turns a candidate into its tag. Defaults to trimming whitespace. Duplicates are checked after it, so `#React` and `react` can be one tag. |
| `validate` | `(tag: string, value: readonly string[]) => boolean` | Accepts or refuses a normalized tag. |
| `onReject` | `(rejections: TagRejection[]) => void` | Called with the candidates an action rejected. |
| `blurBehavior` | `"keep" \| "commit" \| "discard"` | What happens to unfinished text on blur. Defaults to `keep`, since focus may move to a picker. |
| `itemToStringLabel` | `(tag: string) => string` | The text a tag is read as. |
| `getAnnouncement` | `(announcement, label) => string` | The words the live region reads, for another language. |

It returns `value`, `inputValue`, `full` (the tags reached `max`), `announcement`, `commit(source?)` to add the unfinished text from your own control, `rootProps`, and `inputProps`.

`details.reason` is `enter`, `delimiter`, `paste` or `blur` for created tags, and the combobox's own reason, such as `chip-remove-press` or `item-press`, for its changes.

A rejection is `{ text, tag, reason, source }`, where `reason` is `duplicate`, `max` or `invalid`. Empty candidates, such as a trailing comma or a blank line, are skipped without a rejection. On Enter or a typed delimiter, invalid text and text past `max` stay in the input so they can be fixed or added once there is room. A duplicate is already a tag, so its text clears.

## Core

`@erbium-ui/react/tag-creation/core` runs without React or a document.

- `splitDraft(text, delimiters)` returns `{ candidates, draft }`: the finished pieces before the last delimiter, and the text after it.
- `splitPaste(text, delimiters)` splits pasted text on the delimiters, line breaks and tabs. `isListPaste` says whether it holds more than one piece.
- `addTags(value, candidates, source, rules)` checks candidates in order against the tags before them and returns `{ value, added, rejected }`.

```ts
import { addTags, splitPaste } from "@erbium-ui/react/tag-creation/core";

addTags(["react"], splitPaste("react, vue\nsvelte"), "paste");
// { value: ["react", "vue", "svelte"], added: ["vue", "svelte"], rejected: [duplicate react] }
```
