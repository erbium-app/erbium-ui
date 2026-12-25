---
title: "Tag Creation"
description: "Turns typed and pasted text into tags."
---

`useTagCreation` holds a list of tags and the text being typed. Spread `inputProps` on an [Input](/docs/native/primitives/input):

```tsx
import { Input } from "@erbium-ui/react-native/input";
import { useTagCreation } from "@erbium-ui/react-native/tag-creation";

const { inputProps, rejected, remove, value } = useTagCreation({ max: 5 });

<Input {...inputProps} />;
```

The return key and a comma add a tag, or the `delimiters` you pass. Backspace in an empty field takes the last one out. Each tag is trimmed and checked for repeats, `max` and your own `validate`; `rejected` says why the last one was refused, and screen readers hear every change.

A pasted list is split at delimiters. iOS and Android may replace line breaks in a field of one line, so a column copied from a spreadsheet can arrive as one tag.
