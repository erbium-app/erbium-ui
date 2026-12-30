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

## Composed plots

Pass rows and an index field to `Chart.Root`. List the parts directly inside `Chart.Plot`. Use `Chart.Line`, `Chart.Area` and `Chart.Bar` with a numeric field in `value` and a human-readable `label`. A `Chart.Band` takes the lower and upper field names. Include `Chart.Grid`, `Chart.XAxis`, `Chart.YAxis`, `Chart.Tooltip` and `Chart.Legend` where needed. Missing fields are checked against the data when it arrives.

The shortcuts are named exports from the same package entry. Use `LineChart`, `AreaChart`, `BarChart` and `ComposedChart` for typed series. Their children can include `Chart.ReferenceArea`, `Chart.Deadline`, `Chart.Weekends`, `Chart.Projection` and `Chart.Brush`. The brush reports start and end dates through `onSelectionChange`. Pass the selected dates as the main plot's `range`.
