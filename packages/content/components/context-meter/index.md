---
title: "Context Meter"
description: "Shows how full a model's context is, in a ring that opens the numbers."
---

## Usage

Import from `@erbium/ui/blocks/context-meter` and place it in the toolbar of a [Composer](/docs/blocks/composer).

```tsx
<ContextMeter used={82_000} limit={200_000}>
  <Button size="sm" variant="outline" onClick={compact}>
    Compact now
  </Button>
</ContextMeter>
```

`used` and `limit` are tokens. Leave it out while either is unknown, rather than showing an empty ring. Children go under the numbers in the popover, such as what takes the room or an action.

The ring turns to the warning colour at 80% and the error colour at 95%. The numbers are in its accessible name, so the colour is never the only sign. Translate `label`, and pass `format` to write the numbers in another language. For other amounts within a range, use [Meter](/docs/components/meter).
