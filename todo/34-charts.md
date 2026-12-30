# Replace TanStack Charts with Bklit charts

Port the web charts from the local `bklit-ui` checkout at `a71feb4c`. Keep Erbium's import paths, separate Charts section and typed shortcuts. Give every Bklit rendering a documented home, even when several share one component. Treat upstream controls as examples of what to render. Choose the styling here.

## Source and ownership

- [ ] Use Bklit's `packages/ui/src/charts` for implementation and tests. Inventory examples in `apps/web/content/docs/{components,utility}` and the corresponding demos. Track each rendering against an Erbium story and test before closing its row below. Record the revision and preserve MIT and nested notices, including `patterns/LICENSE-visx-pattern`, in redistributed sources and builds. Exclude Studio, its presets and its dependencies. Consumers must never resolve a local checkout.
- [ ] Keep web-only math in server-safe files under `packages/react/src/chart` and family folders. Start with typed fields, stable series IDs, missing values, domains, ticks, stacking, bands, hit testing and formatting. Move pure logic into `packages/core/src/chart` as a native consumer adopts it. Use the same fixtures across platforms then. Follow `31-react-native.md` before native work. This plan replaces the web integration.
- [ ] Put layout, scales, path generation, SVG elements, canvas lifecycle, measurement, pointer and keyboard handling, accessible descriptions, state, motion orchestration and cleanup in React. Separate generic parts from family geometry. Share a coordinate system within a plot. Polar, hierarchy and map charts should own their own projection and selection logic.
- [ ] Use `core.ts`, `parts.tsx`, `client.ts` and `index.ts` with named exports, React facades, source and published exports, manifest tests and server-render tests. Only the React build emits the client directive. Import individual geometry dependencies where needed. Check packed imports so a line chart never loads maps, shaders or the full gallery.
- [ ] Keep `packages/ui/src/charts` as thin wrappers. Apply classes, slots, skeleton hints and designed defaults in wrappers and `styles/chart.css`. Define the visual values as tokens. React receives resolved measurements or paint values where geometry or canvas requires them. Use React shortcuts for automatic composition so UI never derives series or coordinates, manages visibility or runs effects.

## Proposed consumer contract

Preserve the common case. A line chart gets axes, grid, tooltip, accessible summary and a legend for multiple series. A single series can use its field name as a label. Allow explicit labels for localization.

```tsx
<LineChart
  ariaLabel="Weekly orders by channel"
  data={weeks}
  index="week"
  series={[
    { key: "web", label: "Web" },
    { key: "store", label: "Store" },
  ]}
/>
```

For custom content, expose named parts. The styled example below adds a range to the same plot. A band has two data bounds. A reference area marks a fixed interval. Keep the two distinct.

```tsx
<Chart.Root ariaLabel="Delivery time in days" data={weeks} index="week">
  <Chart.Plot>
    <Chart.Grid />
    <Chart.Band lower="p10" upper="p90" />
    <Chart.Line value="median" label="Median" />
    <Chart.XAxis />
    <Chart.YAxis />
    <Chart.Tooltip />
  </Chart.Plot>
  <Chart.Legend />
</Chart.Root>
```

- [ ] Implement both paths over the same React parts. Type field names against rows in shortcuts. For composition, validate child field references against the root and document the limits of JSX type inference. Resolve series before first paint so legends, domains and accessible text agree during hydration. Keep heavy parts on dedicated family entries.
- [ ] Follow existing Base UI conventions for refs, `render`, state-aware classes and data attributes on replaceable elements. Keep existing `hiddenSeries`, `defaultHiddenSeries`, `onHiddenSeriesChange` and add cancellable details with reasons for interactions. Apply the same pattern to brush range and drill-down selection. Keep transient pointer updates local to the plot.
- [ ] Preserve category, numeric and UTC indexes, readonly rows, locale and formatters. Use family data shapes for OHLC, samples, hierarchy, nodes and links, tasks and geographical features. Accept precomputed summaries where appropriate. Never silently aggregate series or convert gaps into zeroes.
- [ ] Expose choices that change meaning, such as stacking, orientation, range, projection or baseline. Use named recipes for visual alternatives such as square bars, glass bars or a patterned area. Keep stroke widths, opacity, blur, pattern pitch, shader uniforms, motion curves and offsets private. No general engine options object.
- [ ] Replace the raw TanStack definition API with composed parts. Document migrations for `Chart`, `chartTheme`, `chartTooltip`, scale helpers, custom colors and any removed props. Preserve useful formatting helpers. Mark breaking changes and give before-and-after examples.

## Design rules to prove in the first charts

| Part | Erbium default |
| --- | --- |
| Series and legend | Allocate `--chart-1` through `--chart-6` by original series order. Keep colors stable when filtering. Pair overflow colors with patterns and text. Use Toggle for visibility, matching swatches, visible focus and wrapping labels. |
| Plot and axes | Transparent plot by default. Use surface tokens for optional backgrounds, border for guides, muted text for ticks and tabular digits for values. Use the spacing scale for gutters, label gaps and tooltip padding. Reduce tick count before clipping. |
| Tooltip and crosshair | Share popover surface, typography, radius and shadow. Anchor to the active datum, respect boundaries and support focus, touch and Escape. Use one formatter for ticks, tooltip and accessible values where precision permits. |
| Bands and annotations | Tint the series for uncertainty. Use neutral fills for weekends, dashed projections, labelled deadlines, reference lines and areas. Keep grid behind marks and focus above effects. Pair gain and loss colors with signs or shapes. |
| Fills and effects | Provide lines, circles, waves, hexagons, path patterns, gradients and dither through curated recipes. Scope SVG IDs per instance. Match legend samples to fills. Keep glow, depth, glass, pulse, particles and shader reveals opt-in. |
| Motion and states | Use Erbium motion tokens. Preserve final geometry for reduced motion, SSR and failed effects. Pause offscreen work and release GPU resources. Use Skeleton with sample rows for unknown data. Distinguish empty, error, all-hidden and loading states. |

## Delivery order and coverage

Each row includes its own examples, docs and tests. Review the first line and bar stories in light, dark, RTL, narrow and reduced-motion layouts before propagating their defaults.

| Wave | Charts | Renderings and interactions to cover |
| --- | --- | --- |
| 1 | Line, Bar | Smooth, linear, step, dots, gaps, multiple axes, backdrop, highlights, glow, bands, trend, projection and brush. Vertical and horizontal, grouped, stacked, negative, range, labels, tracks, squares, lollipop, whiskers, ticks, depth, glass and pulse. |
| 2 | Area, Scatter, Heatmap | Solid, gradient, pattern, dither, stack and gaps. Grouped points, jitter, offset ring and gradient. Keep arbitrary x/y matrices and explicit row and column ordering alongside calendar levels, separators and legend. |
| 2 | Pie, Radar | Pie and donut, center, ticks, patterned slices. Radar grid, axes, labels, points, overlapping areas and explicit maximum. |
| 3 | Composed, Candlestick, Waterfall, Box Plot, Violin | Mixed marks, price and volume, averages, OHLC aggregation and closed markets, totals and connectors, grouped distributions, outliers, split, raincloud, horizontal and box overlays. |
| 3 | Live Line, Profit/Loss Line, Sparkline, Particle Line | Windowing, pause and momentum, signed segments and zero baseline, inline line/area/bar, hover, particle segments and transitions. |
| 4 | Ring, Radial, Gauge, Funnel | Concentric rings, labels and center. Partial and full arcs, dot/bar/ring/line/area and scrubber. Linear and dial gauges, ticks, zones, needles and progress. Funnel stages, orientation and conversion. |
| 5 | Treemap, Sunburst, Sankey, Gantt | Squared, convex, bubbles and contours. Drill-down, breadcrumbs, segment labels, flow nodes and links, task dependencies, progress, selection, deadlines, pan and zoom. |
| 6 | Choropleth, Globe | Feature data, no-data patterns, graticules, dot grid, markers, camera, perspective, view, zoom and touch. Accept caller data. Audit licenses before shipping map fixtures. |

- [ ] Before wave 1, capture current stories and behavior as fixtures. Prototype the most expensive effect and a map import in isolation to check dependency and fallback costs. Include all utility examples in the coverage inventory, especially custom indicators, callouts, markers, crosshair, date highlights, brush, particle and shader reveals. Test Canvas and WebGL loss with a readable static fallback.
- [ ] Cut over after wave 2 once all seven existing families and the custom composition story have replacements. Migrate showcase data types and downstream imports, remove TanStack chart dependencies, theme bridges and obsolete registry dependencies. Search source, installation, getting started and chart references for residual instructions. Leave unrelated TanStack packages alone.
- [ ] Keep `chart` as the foundation page under `/docs/charts`. Add a gallery grouped by user need, with one page per family and stories for alternate renderings. Put reusable parts and effect recipes in Charts too. Keep interactive examples out of the general Components section. Use `packages/content/src/sections.json`, showcase catalogs, variant files and `packages/content/components/<name>/index.md` plus story Markdown. Add primitive pages, cross-links, both React index tables and the React README.
- [ ] For each wave test math, pointer and keyboard equivalence, touch, RTL, controlled state and cancellation, unique IDs, hydration, resize, reduced motion, unmount and large datasets. Provide a text summary and accessible data alternative without relying on hover. Check a registry-installed consumer and compare packed dependency sizes against the first baseline.
- [ ] Run targeted tests, `vp run react:test`, file checks, Stylelint, type checks and `vp run ready`. Follow published package version rules, regenerate both registries when versions change, verify registry output after commit and run release checks. Include upgrade notes with breaking commits.
