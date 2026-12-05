---
title: "Shake"
description: "Shake an element to signal an error."
---

## Usage

Replays error feedback on an element without changing its validation state. The animation respects the reduced motion preference and RTL direction.

Import `shake` from `@erbium/ui/lib/shake` and call it with an element. A call while the element is still shaking lets that shake finish, so feedback that fires twice for one mistake reads as one shake.

When the feedback follows state, use `useShake(signal, target)` instead. It shakes what `target` returns each time `signal` changes to a value other than `undefined`, `null`, or `false`: a submit count, an error status, or a fresh list of issues or refused items. The value at mount never shakes, so a remount replays nothing, and `target` runs a frame after the change, once the error has rendered.

```tsx
useShake(status === "error", () => rootRef.current);
```

Erbium's components already do this. Inside a TanStack Form, `field.Field` and every bound field shake on a rejected submit; see [Form](/docs/components/form). An OTP field shakes on a wrong code, a questionnaire on a refused step, and `ComboboxChips` when its `rejected` list changes.
