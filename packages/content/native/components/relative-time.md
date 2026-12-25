---
title: "Relative Time"
description: "How long ago or how far ahead a moment is, kept current."
---

`RelativeTime` takes a `date` and the style of the text around it. `RelativeTimeProvider` shares a `locale`, `timeZone` and the other settings. `RelativeTimeCard` opens the exact moment, in the device's time zone and in UTC.

React Native's engine has no `Intl.RelativeTimeFormat`. English works without it. For another language pass `labels`, with `now`, `past` and `future`; `Intl` still writes the units and digits:

```tsx
<RelativeTimeProvider
  locale="fa-IR"
  labels={{
    future: (duration) => `${duration} دیگر`,
    now: "همین حالا",
    past: (duration) => `${duration} پیش`,
  }}
>
```

Without `labels` such a language shows the date. A polyfill of `Intl.RelativeTimeFormat` is used when the app loads one.
