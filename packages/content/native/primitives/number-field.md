---
title: "Number Field"
description: "A number, typed or changed in steps."
---

`format` and `locale` decide how the number shows at rest. While it is edited, the text holds only digits, a sign and a decimal mark. The digits of other scripts are understood, and so is a decimal mark from a keyboard in another language.

`onValueChange` runs on every keystroke and step, `onValueCommitted` once the input loses focus or a press on a button ends.

Use the styled [Number Field](/docs/native/components/number-field) for Erbium’s design.

## Anatomy

```tsx
import { NumberField } from "@erbium-ui/react-native/number-field";

<NumberField.Root defaultValue={2} min={0} max={10}>
  <NumberField.Group>
    <NumberField.Decrement />
    <NumberField.Input />
    <NumberField.Increment />
  </NumberField.Group>
</NumberField.Root>;
```
