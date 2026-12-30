# Charts

The web gallery covers all 26 Bklit families, with calendar and matrix heatmaps available separately. The starting point is [Chart](/docs/charts/chart) in the docs. See `packages/content/changelog/0.22.0.md` for the migration.

## Ownership

- React owns the `@erbium-ui/react/chart` facade, server-safe helpers and the client parts. Web-only geometry stays in `packages/react/src/chart`. Move pure functions to `@erbium/core/chart` when a native implementation shares them. Read [the native plan](./31-react-native.md) before that work.
- The web renderer uses the published `@bklit/ui` beta. The reference checkout was `bklit-ui` at `a71feb4c`. Its newer violin and treemap exports were missing from the package, so Erbium implements those layouts with D3. The convex layout uses weighted slanted columns. Studio is outside the integration.
- Styled registry items live in `packages/ui/src/charts`. Keep styling and surface overrides in `packages/ui/src/styles/chart.css`. Check the Bklit panel slot, prefixed classes, Sunburst labels and SVG IDs on upgrades. The standalone Tooltip, Hover Card and chart panels share `surface-overlay`.

## Remaining verification

- [ ] Review narrow layouts, light and dark palettes, RTL, focus and touch on real devices. Check the hover panel rim at rest and during size changes, especially on Gantt and Choropleth.
- [ ] Compare particle and shader effects with and without hardware acceleration and reduced motion. The DOM tests cover the fallback path. They do not measure graphics performance.
- [ ] Review additional upstream recipes against the opinionated API, especially custom indicators, particle reveals on other families, and freeform treemap contours. Keep new visual settings out of data contracts.
- [ ] Measure bundle costs for a single installed chart and the geo and effect recipes when updating Bklit. Recheck a fresh registry install after the React version is published.
