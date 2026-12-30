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

`Meter` renders a linear bar by default. When adding a label or value, include `MeterTrack` with a `MeterIndicator` inside it for a bar, `MeterSegments` for a few steps, or `MeterRing` for a circle. All read the range from the same root.

Give each meter a visible `MeterLabel` or an `aria-label`. Base UI exposes the measurement and bounds through `role="meter"`. By default, `MeterValue` displays the localized percentage. Pass `format` to the root to show the measurement in its own units, or use `getAriaValueText` to describe it to screen readers.

## Variants

Set `variant` on the root to say what the value means: `info`, `success`, `warning` or `error`. It colors a bar, segments and a ring alike. The meter does not pick one for you, so decide from the value:

```tsx
<Meter value={used} variant={used > 90 ? "error" : "default"} />
```

Say the meaning in words as well, in the label or the value.

## Segments

`MeterSegments` splits the range into `count` equal parts, for a score with a few steps. A part fills as soon as the value enters it, so whole steps line up when `max` equals `count`:

```tsx
<Meter value={3} max={4} variant="success" getAriaValueText={() => "Good"}>
  <MeterLabel>Password strength</MeterLabel>
  <MeterValue>{() => "Good"}</MeterValue>
  <MeterSegments count={4} />
</Meter>
```

| Attribute      | On           | Meaning                            |
| -------------- | ------------ | ---------------------------------- |
| `data-variant` | `Meter`      | The variant.                       |
| `data-filled`  | Each segment | Present when the value reaches it. |

## Circular indicator

The ring starts at twelve o’clock and fills clockwise. Changes animate unless the reader prefers reduced motion. The geometry uses the unrounded fraction of the range, even when the displayed percentage rounds to a whole number.

| Prop | Default | Purpose |
| --- | --- | --- |
| `value` | Inherited | Measurement. Required outside a meter. |
| `min`, `max` | `0`, `100` | Bounds for a standalone ring. Inside a meter the root takes precedence. |
| `thickness` | `var(--track-thickness)` | Matches the linear track (0.25rem). Pass a number to override it as a percentage of the diameter, limited to 1–50. |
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
