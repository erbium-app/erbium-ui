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

## Visual treatments

For interval data, set a bar's `baseKey` to the lower bound. Use `variant="glass"` for depth or `variant="pulse"` to mark the latest bar. Choose `fill="pattern"` or `fill="dither"` on areas. The `reveal` effect is optional and respects reduced motion. Charts share the popup surface and compact label typography with other Erbium controls.

## Installing a chart

Install the chart item and Erbium styles together. The chart item imports its primitive from `@erbium-ui/react/chart`. The styles include the matching Bklit stylesheet, so no additional chart CSS import is needed.
