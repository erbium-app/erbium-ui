---
title: "Truncate"
description: "Headless overflow detection for text that CSS truncates, and middle splits for file names."
---

CSS cuts text off well: `text-overflow: ellipsis` for one line, `line-clamp` for several, `mask-image` for a fade. It cannot say whether it cut anything. `Truncate.Root` measures that, so a fade, a tooltip or a style applies only to text that is actually cut off.

The whole text stays in the page, so screen readers, find in page and copying get all of it. Nothing is measured on the server, and the server's HTML is the final text, so hydration never changes it.

Use [styled Truncate](/docs/components/truncate) for Erbium's ellipsis, fade and tooltip.

**Import:** `@erbium-ui/react/truncate`

## Anatomy

```tsx
import { Truncate } from "@erbium-ui/react/truncate";

<Truncate.Root className="label">{project.name}</Truncate.Root>;
```

```css
.label {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.label[data-truncated] {
  text-overflow: clip;
  mask-image: linear-gradient(to right, black calc(100% - 2rem), transparent);
}
```

The element needs a bounded width, such as a flex child with `min-width: 0`. For several lines, clamp it with `line-clamp` or a `max-height` in `lh`.

## API

### Root

Renders a `<span>`. It takes `render`, and `className` as a string or a function of state.

| Prop | Type | Description |
| --- | --- | --- |
| `onTruncatedChange` | `(truncated: boolean) => void` | Called when the text starts or stops being cut off. |

| Attribute        | Present when                          |
| ---------------- | ------------------------------------- |
| `data-truncated` | The text runs past the element's box. |

Single-line text (`white-space: nowrap` or `pre`) is truncated when it is wider than its box. Wrapping text is truncated when it is wider, or more than a pixel taller.

It measures after every render, since a render can change its text, `class` or `style`, and again when its box resizes or a web font finishes loading. Every instance on the page shares one ResizeObserver. Text changed outside React, without a render, is not measured until the next resize.

## Server-safe helpers

The following helpers from `@erbium-ui/react/truncate` also run on the server.

- `isTruncated(metrics)` reads `clientWidth`, `scrollWidth`, `clientHeight`, `scrollHeight` and whether the text wraps.
- `splitMiddle(text, { end })` splits text for a middle ellipsis into `{ start, end }`. Truncate the start and keep the end whole. `end` counts graphemes and defaults to a file name's extension and the 5 characters before it, or the last 8 characters of other text. The end keeps at most half the text.

```tsx
const { start, end } = splitMiddle("quarterly-report-final.pdf");
// start: "quarterly-report-", end: "final.pdf"

<span className="name">
  <Truncate.Root className="label">{start}</Truncate.Root>
  <span className="end">{end}</span>
</span>;
```

```css
.name {
  display: flex;
  min-width: 0;
}

.end {
  flex-shrink: 0;
  white-space: pre;
}
```

Give the start `white-space: pre` instead of `nowrap`, so a space at the cut stays.
