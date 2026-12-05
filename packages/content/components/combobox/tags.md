---
title: "Tags"
description: "Type tags into a chips field: Enter or a comma adds one, and a pasted list adds several."
---

Pair a multiple combobox with [`useTagCreation`](/docs/react/tag-creation) to type tags instead of picking them. Spread `rootProps` on `Combobox` and `inputProps` on `ComboboxChipsInput`, and pass `rejected` to `ComboboxChips` so the field shakes whenever a tag is refused, such as a duplicate, one past `max`, or one `validate` rejects. Enter or a comma turns the typed text into a chip, and pasting a comma or line-separated list adds one chip per item. The combobox keeps the chips: arrow keys move between them, and Backspace in an empty input removes the last one.

Render `tags.announcement` in a polite live region, so screen readers hear what was added, removed, or refused.
