---
title: "Use Router Pending"
description: "Know when TanStack Router is resolving a navigation."
---

## Usage

`useRouterPending` returns `true` while TanStack Router resolves a navigation: matching, `beforeLoad`, loaders, and lazy route chunks. Preloads do not count. Use it to show that a click is being answered while the current page stays on screen.

**Import:** `@erbium/ui/hooks/use-router-pending`

```tsx
import { LogoLoader } from "@erbium/ui/components/logo-loader";
import { useRouterPending } from "@erbium/ui/hooks/use-router-pending";

const NavigationIndicator = () => {
  const navigating = useRouterPending();

  return <LogoLoader loading={navigating} delay={150} label="Loading page" />;
};
```

Call it inside the router, in a layout that stays mounted across navigations, such as the app header. Delay the indicator a little, as `delay` does above, so quick navigations show nothing.

[App Shell](/docs/blocks/app-shell) already shows a progress bar in its header with this hook.

## Other loading states

- For content that is not known yet, give the route a `pendingComponent` with a [Skeleton](/docs/components/skeleton).
- For a request that is not a navigation, use its own flag, such as a query's `isFetching`.
- To shorten the wait, use [Link](/docs/components/link), which preloads a route before the click.
