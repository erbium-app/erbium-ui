---
title: "Chart"
description: "Compose a plot with series controls, accessible values and shared number formatting."
---

Use [styled Chart](/docs/charts/chart) for Erbium colors, spacing and typography.

## Anatomy

```tsx
import { Chart, useChartSeries } from "@erbium-ui/react/chart";

function Revenue({ children }: { children: React.ReactNode }) {
  const state = useChartSeries([{ key: "sales", label: "Sales" }]);
  return (
    <Chart.Frame ariaLabel="Revenue" empty={!state.visible.length}>
      <Chart.Legend {...state} />
      {children}
    </Chart.Frame>
  );
}
```

## API

`Chart.Frame` takes `ariaLabel`, optional `height`, `empty` and `emptyMessage`. The legend exposes a pressed button for each visible series and keeps hidden series available to restore.

`useChartSeries(series, options)` returns `all`, `visible`, `hidden` and `toggle`. Control visibility with `hiddenSeries` or initialize it with `defaultHiddenSeries`. The second argument to `onHiddenSeriesChange` includes the event, a `legend-press` reason and `cancel()`.

`chartNumberFormat(options, locale)` and `formatChartIndex(value, locale)` work during server rendering.
