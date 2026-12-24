---
title: "Password Field"
description: "A password with a button that shows it."
---

The root renders no element. `usePasswordFieldInput` returns the props that turn a text input of your own into the password’s.

Use the styled [Password Input](/docs/native/components/password-input) for Erbium’s design.

## Anatomy

```tsx
import { PasswordField } from "@erbium-ui/react-native/password-field";

<PasswordField.Root>
  <PasswordField.Group>
    <PasswordField.Input />
    <PasswordField.Toggle>
      <PasswordField.ToggleIndicator />
    </PasswordField.Toggle>
  </PasswordField.Group>
</PasswordField.Root>;
```
