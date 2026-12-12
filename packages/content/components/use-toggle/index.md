---
title: "Use Toggle"
description: "Flip a boolean with a stable callback."
---

## Usage

Use `useToggle` when an action always reverses the current state.

```tsx
import { useToggle } from "@erbium/ui/hooks/use-toggle";

const [playing, togglePlayback] = useToggle(true);
```

The initial value defaults to `false`. Pass the callback directly to `onClick` or call it without arguments. Each call flips the latest value, even when React batches several calls.

For a button that stays pressed, use [Toggle](/docs/components/toggle). For a control that supplies the next value through a callback such as `onOpenChange`, use `useState` so you can set that value directly.
