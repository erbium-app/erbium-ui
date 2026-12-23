---
title: "Meter"
description: "Show a measurement within a known range as a bar or a ring."
---

## Usage

Use a meter for storage, battery level or context usage. Use [Progress](/docs/components/progress) for a task moving toward completion.

```tsx
import {
  Meter,
  MeterLabel,
  MeterRing,
  MeterValue,
} from "@erbium/ui/components/meter";

<Meter value={128} max={200} className="w-fit flex-col items-center">
  <div className="relative grid place-items-center">
    <MeterRing className="size-16 text-primary" />
    <MeterValue className="absolute ms-0" />
  </div>
  <MeterLabel>Storage used</MeterLabel>
</Meter>;
```

## Choosing a shape

`Meter` renders a linear bar by default. When adding a label or value, include `MeterTrack` with a `MeterIndicator` inside it for a bar, or use `MeterRing` for a circle. Both read the range from the same root.

Give each meter a visible `MeterLabel` or an `aria-label`. Base UI exposes the measurement and bounds through `role="meter"`. By default, `MeterValue` displays the localized percentage. Pass `format` to the root to show the measurement in its own units, or use `getAriaValueText` to describe it to screen readers.

## Circular indicator

The ring starts at twelve o’clock and fills clockwise. Changes animate unless the reader prefers reduced motion. The geometry uses the unrounded fraction of the range, even when the displayed percentage rounds to a whole number.

| Prop | Default | Purpose |
| --- | --- | --- |
| `value` | Inherited | Measurement. Required outside a meter. |
| `min`, `max` | `0`, `100` | Bounds for a standalone ring. Inside a meter the root takes precedence. |
| `thickness` | `var(--track-thickness)` | Matches the linear track (0.25rem). Pass a number to override it as a percentage of the diameter, limited to 1–50. |
| `strokeLinecap` | `"butt"` | Use `"round"` for rounded ends. Flat ends preserve small gaps near full capacity. |
| `className` | `size-4 shrink-0` | Set the size and inherited stroke color. |
| `trackClassName` | `opacity-20` | Style the background circle. |
| `indicatorClassName` | — | Style the filled arc independently. |

Values outside the range clamp to its endpoints. A reversed, empty or non-finite range renders an empty ring. Omit the meter while the measurement is unknown.

### Inside a button

`MeterRing` is decorative. When a button opens usage details, put the measurement in the button’s accessible name. [Context Meter](/docs/blocks/context-meter) uses this pattern in the composer.

```tsx
<button type="button" aria-label="Context usage, 82,000 of 200,000 tokens">
  <MeterRing value={82_000} max={200_000} />
</button>
```
