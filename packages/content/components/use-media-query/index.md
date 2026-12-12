---
title: "Use Media Query"
description: "Track whether a CSS media query matches."
---

## Usage

`useMediaQuery` returns whether a CSS media query matches, and updates when that changes. It is the hook from [Base UI](https://base-ui.com), exported so the library and your app share one.

**Import:** `@erbium/ui/hooks/use-media-query`

```tsx
import { useMediaQuery } from "@erbium/ui/hooks/use-media-query";

const canHover = useMediaQuery("(hover: hover)", {});
```

The second argument is required. Pass `{}` for the defaults.

Use it when the query changes what you render or how it behaves. When only the styles change, use a CSS variant such as `md:` or `motion-reduce:`, which is right from the first paint. For the system motion preference, use [Use Reduced Motion](/docs/hooks/use-reduced-motion). For the library's mobile breakpoint, use [Use Is Mobile](/docs/hooks/use-is-mobile).

## Server rendering

The server cannot know the answer, so the server and the first client render both use `defaultMatches`, and the real value follows once the page hydrates.

```tsx
const isWide = useMediaQuery("(width >= 64rem)", { defaultMatches: true });
```

- `defaultMatches` is the value used until the query can be read. Defaults to `false`.
- `noSsr` reads the query on the first render. Use it only in apps that never render on the server.
- `ssrMatchMedia` answers the query on the server, for example from a client hint.
- `matchMedia` replaces `window.matchMedia`, for example to read an iframe's window.
