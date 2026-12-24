---
title: "OTP Field"
description: "A one-time code in slots."
---

The root holds one invisible text input over its slots. Each `OTPField.Input` shows the character at its `index`, and its `children` can be a function of `{ character, active, filled }`. `active` marks the slot that the next character goes to.

Screen readers find one input, which takes its name from `aria-label` or from the [Field](/docs/native/primitives/field) around it.

Use the styled [OTP Field](/docs/native/components/otp-field) for Erbium’s design.

## Anatomy

```tsx
import { OTPField } from "@erbium-ui/react-native/otp-field";

<OTPField.Root length={2} onValueComplete={verify}>
  <OTPField.Input index={0} />
  <OTPField.Input index={1} />
</OTPField.Root>;
```
