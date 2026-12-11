---
title: "Use Is Mobile"
description: "Detect whether the viewport is mobile-sized."
---

## Usage

`useIsMobile` returns `true` while the viewport is narrower than 48rem, just below Tailwind's `md:` breakpoint. [Sidebar](/docs/components/sidebar) uses it to become a sheet, so your layout can change at the same width.

**Import:** `@erbium/ui/hooks/use-is-mobile`

```tsx
import { useIsMobile } from "@erbium/ui/hooks/use-is-mobile";

const isMobile = useIsMobile();

return isMobile ? <EditProfileDrawer /> : <EditProfileDialog />;
```

Use it when the two sizes need different components or behavior. When only the styles change, use `md:` or `max-md:`, which is right from the first paint.

It measures the viewport, not the device: a narrow desktop window is mobile too. To ask about touch, use [Use Media Query](/docs/hooks/use-media-query) with `(pointer: coarse)`.

## Server rendering

The value is `false` on the server and on the first client render, then updates once the page hydrates. The hook takes the same options as `useMediaQuery`:

- `useIsMobile({ defaultMatches: true })` starts as mobile instead.
- `useIsMobile({ noSsr: true })` reads the viewport on the first render. Use it only in apps that never render on the server.

The query itself is exported as `MOBILE_QUERY`, for code outside React.
