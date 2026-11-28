---
title: "Breadcrumb"
description: "Links that show the current page’s location."
---

Pass the parent pages in path order and the current page as a label. Breadcrumb adapts to the width of its container. When the full path no longer fits, the ellipsis opens a menu of hidden parents in path order.

```tsx
import { Breadcrumb } from "@erbium/ui/components/breadcrumb";

<Breadcrumb
  items={[
    { label: "Home", href: "/" },
    { label: "Components", href: "/docs/components" },
  ]}
  currentPage="Breadcrumb"
/>;
```

Give the breadcrumb a container with a bounded width. In a flex or grid layout, allow its wrapper to shrink with `min-w-0`. The trail keeps the first link visible whenever it fits beside the ellipsis and current page. Any remaining space goes to nearby ancestors. The current page label truncates as a last resort.

| Prop            | Description                                                                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `items`         | Parent pages in path order. Each entry has a text `label` and Router's link options: `to` (with `params` and `search`) for a route, or `href` for a fully built URL. Use a stable `id` if destinations or labels repeat. |
| `currentPage`   | The label for the current page. Pass an empty `items` array to show this label by itself.                                                                                                                                |
| `separator`     | Optional text or icon between crumbs. Defaults to a chevron.                                                                                                                                                             |
| `overflowLabel` | Optional accessible name for the ellipsis button.                                                                                                                                                                        |

For bespoke markup such as a named dropdown in the trail, compose `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbSeparator`, and `BreadcrumbPage` as children of `Breadcrumb`. In that composition you control wrapping and which entries appear.

In a TanStack Router app, the **TanStack Router** example shows how to derive the trail from the active route matches and define labels once on each route.

## Portal container

The overflow menu portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` on `Breadcrumb` to keep it visible.
