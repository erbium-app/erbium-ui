# 05 — Paper design kit

Reviewed 2026-12-03. The code side is ready: the token audit, the choice controls, carved group seams and the native-element sweep ([21](./21-native-elements.md)) are committed. What remains is building the kit in Paper. The [research note](./05-paper-design-research.md) is a dated snapshot of Paper's capabilities; recheck anything it claims before relying on it.

This file is a handoff: an agent should be able to work through the steps below in order without other context.

## Where things are

- **Paper file:** `Erbium-UI`, id `01M8WZVFRKS8CKZSTBKBWN9KEQ`, one empty page (`Page 1`), no tokens and no artboards as of 2026-12-03.
- **Paper MCP:** read `get_guide({ topic: "paper-mcp-instructions" })` once per session before any other Paper tool, and `get_font_family_info` before the first text. Tokens: `create_tokens`, `set_tokens`, `get_tokens`. Layers: `create_page`, `create_artboard`, `write_html` (inline styles only; classes and selectors are ignored), `update_styles`, `duplicate_nodes`, `rename_nodes`, `set_text_content`, `get_screenshot`. Call `finish_working_on_nodes` when done with a set of nodes. Never show node ids to the user.
- **Token sources (`packages/ui/src/styles`):**
  - `theme.css`: colour roles in `:root` (light) and `.dark`, exposed as `--color-*` in `@theme inline`; motion easings and durations in `@theme`. The tag palette's naming convention is the comment above it.
  - `surfaces.css`: surface face, rim, highlight, shadow and divider tokens per theme (`:root` / `.dark`), and the surface roles (`surface-flat`, `-control`, `-field`, `-panel`, `-overlay`, `-modal`, `-footer`, `-frame`, `-framed`, `-well`, `-knob`, `-ghost-*`, `-fill-*`, `-tint-*`, `-tag-*`), carve utilities (`carve-rule`, `carve-top`, `-bottom`, `-start`, `-end`) and the button-group seam rules.
  - `sizing.css`: control heights (desktop, and stepped up 0.25rem below 48rem), choice size, the six gap steps (`--space-joined` 2px to `--space-page` 48px), panel padding, radius utilities including `rounded-inset-*`.
  - `typography.css`: text roles in `@theme static` (`display`, `title`, `subtitle`, `body`, `caption`, `control`, `control-sm`, `metadata`, `code-block`, `inline-code`, `field`, `editable`), each with size, line height and weight; an Arabic-script block overrides line heights.
  - `fonts.css` and `assets/fonts`: Cal Sans 2.0 VF, Paper Mono, Vazirmatn.
  - `brand/logo.css`: logo body and shadow colours per theme; the mark itself is in `components/logo-loader.tsx`.
- **Rendered reference:** the docs site (`vp run docs`, port 3001, pages at `/docs/components/<name>`; theme via `localStorage.setItem('erbium-theme', 'light' | 'dark')`). Storybook's build is broken, so take rendered specimens from the docs. The foundations are documented in `packages/content/components/{colors,surfaces,typography,sizing}/index.md`.

## Decisions

- **Themes without modes.** Paper tokens hold one value each. Theme tokens are named in matching pairs, `--color-light-<role>` and `--color-dark-<role>`, so a layer changes theme with one find-and-replace. Collapse the pairs when Paper ships modes.
- **Resolved values.** Paper takes plain values (`oklch(...)`, hex, px). Tokens built with `color-mix`, `calc` or `var()` are pushed as the browser's resolved value, or as a `var(--…)` alias when the source is a plain alias of another pushed token.
- **No shadow tokens.** Paper has none, so surface elevation lives on the surface recipes page as exact `box-shadow` stacks per role, state and theme.
- **Specimens.** Render the real component in the docs, read its computed styles, and write it into Paper as inline-styled HTML; then clean the layers: names (`Button / outline / sm / disabled`), token bindings, no stray wrappers. Paper shows appearance; behaviour stays in code.
- **Sizes.** Desktop, tablet and mobile. Mobile steps every control height up by 4px (`sizing.css`); the canvas shows each breakpoint as its own artboard.
- **Fonts.** Cal Sans 2.0 VF (400–700) is installed locally from `packages/ui/src/assets/fonts`, and 500–700 render in Paper; Google only serves Regular. Its `opsz` default is 14, which matches control and caption text. Paper Mono and Vazirmatn come from Google Fonts. Latin text names Cal Sans; Persian specimens name Vazirmatn, since Paper has no `unicode-range`.
- **Shell.** Follows the effect-directory frame: a centred column with a carved line 2rem outside each edge, carved horizontal rules with a dot on each crossing, and a header row with the Erbium logo and the breadcrumb. Each component page has a title, two or three lines of text, and light and dark columns where each row is one state.
- **Boundaries.** React and Base UI own behaviour and accessibility; `packages/ui/src` owns implementation and tokens. Paper documents states and visuals for designers composing pages; it does not repeat the docs' usage examples or the stories. A design change found in Paper goes back to code first, then Paper is resynced.

## Steps

Stop for the user's review where a step says so. Commit repository changes as you go (`CLAUDE.md` rules: lowercase conventional commits on `main`, a why body, no attribution, never `--no-verify`).

1. **Token export script.**
   - [x] Write `scripts/paper-tokens.ts` (run with `vpx`). It opens the docs site in Playwright once per theme, resolves every token listed below with `getComputedStyle` on probe elements, and writes `design/paper-tokens.json`: an ordered array of `{ type, name, value, description }` entries in Paper's `create_tokens` shape. Normalise colours to `oklch()` (convert `color(srgb …)` and `rgb()` results). Keep descriptions short: the role, and where it is used.
   - [x] Coverage and names:
     - Colour roles from `theme.css` and the surface tokens from `surfaces.css`: `--color-light-<role>` and `--color-dark-<role>`, neutrals first, then primary, secondary, accents, status, tags, sidebar, chart. Theme-independent colours (none expected) take a plain `--color-<role>`.
     - Logo: `--color-light-logo-body`, `--color-light-logo-shadow` and the dark pair.
     - Radius: the `--radius-*` scale.
     - Spacing: the six gap steps (`--spacing-joined` … `--spacing-page`), panel paddings, control heights (`--spacing-control-xs` … `-lg`) and their mobile values (`--spacing-control-mobile-*`), choice size.
     - Typography: `--font-family-sans` (Cal Sans), `--font-family-mono` (Paper Mono), `--font-family-arabic` (Vazirmatn); per text role `--font-size-<role>`, `--line-height-<role>`, `--font-weight-<role>`.
     - Breakpoints: the Tailwind breakpoints in use (at least `md` 48rem).
   - [x] Add a `paper:tokens` script to the root `package.json` and commit the script and the generated JSON.
   - Regenerate with `vp run docs` running in another terminal. Install the browser once with `vp exec playwright install chromium --only-shell`, then run `vp run paper:tokens`. To use an installed Google Chrome, run `PAPER_CHROMIUM_CHANNEL=chrome vp run paper:tokens`.
2. **Push tokens to Paper.**
   - [x] Read the JSON and call `create_tokens` in batches of about 50, in file order. Check every entry returned `created`.
   - On a resync, `get_tokens` first, then `set_tokens` for changed values and deletions, and `create_tokens` only for new names, so existing bindings survive.
   - [x] Verify with `get_tokens` that the count matches the JSON. Paper returned all 271 names, types and descriptions. Its readback rounds OKLCH values, quotes font families and returns font weights as strings.
   - **Stop for review** of names and values before creating pages.
3. **Pages.** Create Paper pages in this order: `Start here`, `Foundations / Colors`, `Foundations / Surfaces`, `Foundations / Typography`, `Foundations / Sizing`, then one page per component family (Actions, Inputs, Choice, Feedback, Overlays, Navigation, Data, Layout, Charts) and `Blocks`. Rename `Page 1` to `Start here`.
4. **Logo.** Export the mark from `logo-loader.tsx` as SVG and place a light and a dark version on `Start here`, bound to the logo tokens.
5. **Page shell template.** Build the shell (see Decisions) once on `Start here` as an artboard named `Template / Component page`, desktop width, both theme columns, bound to tokens throughout. **Stop for review**, then duplicate it for each page instead of rebuilding it.
   - Progress on 2026-12-03. `Start here` and all planned pages exist. Paper added new pages at the top, so the page list still needs reordering. The desktop light artboard is complete and visually checked. The desktop dark artboard has its header and initial content. Paper reached its weekly MCP limit before the dark artboard and the tablet and mobile pairs could be finished. The logo in each desktop header uses paths from the resting mark and the theme's logo tokens.
6. **Surface recipes.** On `Foundations / Surfaces`, one row per surface role and state (rest, hover, pressed, focus, invalid, disabled, selected where it applies), light and dark columns. Each swatch shows the face colour token and the exact `box-shadow` stack copied from the browser's computed style, written out as text beside it. Include the carve rule and a joined button group seam.
7. **Foundations pages.** Colors (every colour token as a swatch with its name, grouped like `theme.css`), Typography (each text role in Cal Sans with size, line height and weight, plus one Vazirmatn sample), Sizing (control heights desktop and mobile, the gap scale, radii and nested radii).
8. **`design/paper.json`.** Map each component and specimen to its Paper page and node (`paperUrl`, `paperNodeId`, `status`: planned, synced or reviewed), following the schema in the research note. Commit it.
9. **Pilot.** Button, Input, Checkbox and Dialog, each with every variant, size and state in both themes, named by public API. Compare each against a docs screenshot. **Stop for review** of naming and method before scaling.
10. **Component families.** Actions, inputs, choice, feedback, overlays, navigation, data and layout, then charts. Skip non-visual items (csp-provider, direction, icon-sprite). Update `design/paper.json` per family.
11. **Blocks.**
12. **Docs links.** Once mappings are reviewed, add "Open in Paper" links to component pages from `design/paper.json`. Show only verified links.

## Keeping it in sync

When tokens change in code, rerun `paper:tokens` and step 2's resync. When a component's look changes, mark its specimens `planned` in `design/paper.json` and redraw them.
