---
title: "Chart"
description: "Choose a chart, format its values and compose multiple marks in one plot."
---

## Structure

Each chart has its own import under `@erbium/ui/charts`. Start with [Line Chart](/docs/charts/line-chart) for trends, [Bar Chart](/docs/charts/bar-chart) for comparisons or [Pie Chart](/docs/charts/pie-chart) for parts of a whole. Use [the React primitive](/docs/react/chart) for custom frames and visibility controls.

## Colors

Series use `--chart-1` through `--chart-6` in order. Hiding a series keeps every other color stable. Use labels to disambiguate similar series.

## Shared props

Give each chart a descriptive `ariaLabel`. Set `height` in pixels. Cartesian charts accept `format`, `indexFormat`, `legend`, `tooltip`, `grid` and `axis`. Import `chartNumberFormat` from `@erbium/ui/charts/chart` to share a localized formatter. Control the legend with `hiddenSeries` and `onHiddenSeriesChange` or initialize it with `defaultHiddenSeries`.

## Composition

Use `ComposedChart` for several marks. Select `mark` per series. Pass `band={{ lower: "low", upper: "high" }}` for an interval, `trend` for a fitted line or `background="dots"` for a patterned plot.
