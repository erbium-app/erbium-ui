---
title: "Reduced Motion"
description: "Read the system motion preference and follow changes in React."
---

The [Use Reduced Motion hook](/docs/hooks/use-reduced-motion) in the Erbium registry exposes the same functions.

**Import** `@erbium-ui/react/reduced-motion`

## Anatomy

```tsx
import { useReducedMotion } from "@erbium-ui/react/reduced-motion";

function Loading() {
  const reduced = useReducedMotion();
  return (
    <span role="status" className={reduced ? undefined : "animate-pulse"}>
      Loading…
    </span>
  );
}
```

## API

`useReducedMotion()` returns a boolean and updates the component when the preference changes. It returns `false` while rendering on the server and hydrating.

`prefersReducedMotion(view?)` reads the preference once. It defaults to the current window. Pass an element’s `ownerDocument.defaultView` for another document. A missing window or unavailable `matchMedia` returns `false`.

Import `prefersReducedMotion` and `REDUCED_MOTION_QUERY` from `@erbium-ui/react/reduced-motion/core` for code that runs outside React.
