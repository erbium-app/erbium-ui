---
title: "Use Event Listener"
description: "Listen for an event on an element, the document, or the window."
---

## Usage

`useEventListener` adds an event listener when the component mounts and removes it when the component unmounts. Use it for events React props cannot reach: those on the document, the window, or an element another component renders.

**Import:** `@erbium/ui/hooks/use-event-listener`

```tsx
import { useEventListener } from "@erbium/ui/hooks/use-event-listener";

useEventListener(
  () => window,
  "online",
  () => {
    void sync();
  }
);
```

The event is typed from the target and the event name, so a `"keydown"` listener on the document receives a `KeyboardEvent`.

For an element you render yourself, use its React prop, such as `onScroll`. For keyboard shortcuts, use `useHotkey` from `@tanstack/react-hotkeys`, which handles platforms, scopes, and typing in fields.

## Target

The first argument is a function that returns the target. It runs after the component mounts, so it can read refs and browser globals, and it never runs on the server.

```tsx
const ref = useRef<HTMLDivElement>(null);

// The form this component happens to be in, if any.
useEventListener(
  () => ref.current?.closest("form"),
  "reset",
  () => {
    setOpen(false);
  }
);
```

Return `null` or `undefined` to listen to nothing.

The target is looked up once, and again only if the event name changes. When an element appears later, call the hook in the component that renders with it.

## Listener

The latest listener always runs, so it can read current props and state without `useCallback` or a ref.

A listener on the document or the window hears events from the whole page, including its fields. Check `event.target` when that matters.

The hook takes no listener options. When you need `capture`, `passive`, or `once`, call `addEventListener` in an effect.
