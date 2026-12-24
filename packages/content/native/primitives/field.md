---
title: "Field"
description: "Joins a control to its label, description and error."
---

React Native has no `aria-describedby`, so the control reads the description and the error as part of its hint. `useFieldControl` joins a control of your own to the field.

Use the styled [Field](/docs/native/components/field) for Erbium’s design.

## Anatomy

```tsx
import { Field } from "@erbium-ui/react-native/field";
import { Input } from "@erbium-ui/react-native/input";

<Field.Root invalid={invalid}>
  <Field.Label />
  <Input />
  <Field.Description />
  <Field.Error />
</Field.Root>;
```
