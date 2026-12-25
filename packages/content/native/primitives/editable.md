---
title: "Editable"
description: "A value, its draft and the switch between them."
---

The primitive keeps the draft apart from the value until it is saved.

Use the styled [Editable](/docs/native/components/editable) for Erbium’s design.

## Anatomy

```tsx
import { Editable } from "@erbium-ui/react-native/editable";
import { Text } from "react-native";

<Editable.Root defaultValue="Lisbon trip">
  <Editable.Preview>{(text) => <Text>{text}</Text>}</Editable.Preview>
  <Editable.Input aria-label="Project name" />
  <Editable.Trigger />
  <Editable.Submit />
  <Editable.Cancel />
</Editable.Root>;
```

`submitMode` says what saves: `enter`, `blur`, `both` or `none`. Leaving the input discards the draft when it does not save.

Inside a `ScrollView`, set `keyboardShouldPersistTaps="handled"`. Otherwise the first press on `Submit` or `Cancel` only closes the keyboard, which counts as leaving.
