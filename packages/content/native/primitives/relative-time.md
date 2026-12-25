---
title: "Relative Time"
description: "A live description of how far a moment is from now."
---

One timer serves every text on the screen, and sleeps until the next one changes. It catches up when the app returns from the background.

Use the styled [Relative Time](/docs/native/components/relative-time) for Erbium’s design.

## Anatomy

```tsx
import { RelativeTime } from "@erbium-ui/react-native/relative-time";

<RelativeTime.Provider date={date} locale="en">
  <RelativeTime.Root />
  <RelativeTime.Absolute />
  <RelativeTime.TimeZoneName />
</RelativeTime.Provider>;
```

`useRelativeTime(date)` returns the same state without an element. Inside a portal, pass `RelativeTimeContext` in its `contexts`.
