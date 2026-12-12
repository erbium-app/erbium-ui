---
title: "Use Reduced Motion"
description: "Follow the system motion preference in React or read it when an interaction starts."
---

## Usage

Use `useReducedMotion` when a change to the system setting should update a mounted component. For example, stop automatic playback while keeping manual navigation available.

```tsx
import { useReducedMotion } from "@erbium/ui/hooks/use-reduced-motion";

const reducedMotion = useReducedMotion();
const autoplay = playing && !reducedMotion;
```

The hook returns `false` on the server and during hydration. It then follows the browser setting. For styling alone, use CSS such as `motion-reduce:transition-none` so the preference applies on the first paint.

## Event handlers

Use `prefersReducedMotion` to read the current preference once. Pass the element’s window when it may be inside an iframe.

```ts
import { prefersReducedMotion } from "@erbium/ui/hooks/use-reduced-motion";

function reveal(element: HTMLElement) {
  const reduced = prefersReducedMotion(element.ownerDocument.defaultView);
  element.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
}
```

Both functions come from [Reduced Motion](/docs/react/reduced-motion).
