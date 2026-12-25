---
title: "Pagination"
description: "The current page and its neighbours."
---

The primitive holds the page and decides which pages to show. It renders no element of its own.

Use the styled [Pagination](/docs/native/components/pagination) for Erbium’s design.

## Anatomy

```tsx
import { Pagination } from "@erbium-ui/react-native/pagination";

<Pagination.Root pageCount={9}>
  <Pagination.First />
  <Pagination.Previous />
  <Pagination.Items>
    {(item) =>
      item.type === "page" ? <Pagination.Page page={item.page} /> : null
    }
  </Pagination.Items>
  <Pagination.Next />
  <Pagination.Last />
  <Pagination.Status />
</Pagination.Root>;
```

An item is a page or an `ellipsis` that stands for the pages left out.
