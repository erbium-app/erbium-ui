# 05 — Paper design kit

Reviewed 2026-12-03. The Paper file `Erbium-UI` exists and is empty. The [research note](./05-paper-design-research.md) is a dated snapshot.

## Boundaries

React/Base UI remains the authority for behavior and accessibility. `packages/ui/src` owns implementation and tokens. Paper documents states and visuals for designers composing pages; it does not repeat the docs' usage examples or the stories.

## Decisions

- **Themes without modes.** Paper tokens hold one value each. Theme tokens are named in matching pairs, `--color-light-<role>` and `--color-dark-<role>`, so a layer changes theme with one find-and-replace. Collapse the pairs when Paper ships modes.
- **Specimens.** Copy the rendered component from Storybook, then clean the layers: names (`Button / outline / sm / disabled`), token bindings, no stray wrappers.
- **Sizes.** Desktop, tablet and mobile. Mobile steps every control height up by 4px (`sizing.css`); the canvas shows each breakpoint as its own artboard.
- **Fonts.** Cal Sans 2.0 VF (400–700) is installed locally from `packages/ui/src/assets/fonts`; Google only serves Regular. Its `opsz` default is 14, which matches control and caption text. Paper Mono and Vazirmatn come from Google Fonts. Latin text names Cal Sans; Persian specimens name Vazirmatn, since Paper has no `unicode-range`.
- **Shell.** Follows the effect-directory frame: a centred column with a carved line 2rem outside each edge, carved horizontal rules with a dot on each crossing, and a header row with the Erbium logo and the breadcrumb. Each component page has a title, two or three lines of text, and light and dark columns where each row is one state.

## Plan

1. Infrastructure
   - [x] Install Cal Sans VF; confirm 500–700 render in Paper.
   - [ ] Token sync script: resolve every token per theme in a browser and push it with the Paper MCP.
   - [ ] Surface recipes page: every surface role, state and theme, with exact shadow stacks (Paper has no shadow tokens).
   - [ ] Logo SVG per theme.
   - [ ] Page shell template, reviewed once, duplicated per page.
   - [ ] `design/paper.json` mapping components to Paper pages.
2. Foundations pages: colors, surfaces, typography, sizing.
3. Pilot: Button, Input, Checkbox, Dialog. Review naming and method before scaling.
4. Component families: actions, inputs, feedback, overlays, navigation, data and layout. Charts last. Skip non-visual items (csp-provider, direction, icon-sprite).
5. Fold the audit below back into `packages/ui`, one commit per decision, then resync tokens.
6. Blocks.

## Audit

Found while preparing the tokens. Each item needs a decision before its Paper page is drawn.

- [x] `--color-error-fill` duplicated `--color-fill-error`. Kept the `fill-*` namespace that `surface-fill-*` resolves; `bg-error-fill` is now `bg-fill-error`, like `bg-tag-red`.
- **Same value, different role: keep.** `secondary`/`muted` (action face vs subdued background) and `sidebar-*` (independently themable, `sidebar-foreground` already differs) follow the shadcn contract.
- [x] **Hover and selected vocabulary.** One ladder in `theme.css`: `accent` (hover, highlight), `accent-pressed` (press, open, expanded, on, current page), `accent-selected` (chosen rows and items). Surfaces tint with it; `muted-hover`, `muted-selected`, `surface-tint-*` and `sidebar-selected` are gone, and the sidebar mirrors the ladder with `sidebar-accent` and `sidebar-accent-pressed`.
- [x] **Two footer treatments.** Table footers now use `surface-footer` like card, dialog, sheet, drawer and alert dialog: one recipe for footers attached to a container. Item and message footers are inset rounded strips and keep `bg-footer carve-top`.
- [x] **Choice controls sit outside surfaces.** Checkbox, radio and both switches are raised: `surface-control` off, `surface-fill-selection` on, `surface-knob` thumbs. Focus, invalid, hover and press come from the surface; their `dark:`, `border-input` and scale classes are gone.
- [x] **One invalid treatment.** Every control shows invalid as the surface's `error` rim in both themes, with no halo. Composites whose state lives on a child or field use `surface-invalid`; segmented control keeps an inset error outline. `--invalid` and `--invalid-halo` are gone. `erbium-controls/use-surface-invalid` rejects invalid border, ring and outline classes on a surface.
- [x] **Theme decisions in components.** Control's value fill and the tooltip keycap use `value-fill`, `value-fill-hover` and `keycap-inverse`; empty and input-group lost dead overrides. `erbium-controls/no-theme-variant` rejects `dark:` in `packages/ui`; only code-block keeps it, for Shiki's per-token theme colours.
- [x] **Shadows outside surfaces.** The kbd hint and the navigation-menu indicator are `surface-overlay`. `erbium-controls/use-surface-elevation` rejects stock Tailwind shadows in `packages/ui`; named shadow tokens and variables stay.
- [x] **Nested radii.** `rounded-inset-N` (and `-s-`, `-e-`) in `sizing.css` is `--radius-lg` minus the inset; input-group and number-field use it. `erbium-sizing/use-nested-radius` rejects hand-computed `calc()` radii.
- [x] **Gap scale.** Six steps in `sizing.css`: joined 2px, tight 4px (was `control-gap`), related 8px, group 16px, section 24px, page 48px. Every gap and `space-*` in code was remapped, and `erbium-sizing/use-space` rejects anything else. Padding and margin still use raw steps; they are component geometry and stay out of the rule for now.
- [x] **Type scale gap.** `text-metadata` is a `@theme` role (`--text-metadata`, size and leading aliased to control-sm, weight 400), so it syncs with the other text tokens; the Arabic-script block sets its leading too.
- [x] **Tag foreground.** Kept: yellow alone is too light for text and needs a stronger face. `--tag-yellow-alpha` (raw) and `--tag-alpha-yellow` (@theme namespace for `--value(--tag-alpha-*)`) follow the same raw/theme split as `--tag-yellow`/`--color-tag-yellow`. The convention is written above the palette in `theme.css`; Paper mirrors the raw names.
- [x] **Light elevation.** Kept on purpose: in light mode the canvas is grey and every raised face is white, separated by rim and drop shadow, the way most light interfaces read. In dark mode each step lightens. The face tokens stay separate in Paper because they differ in dark; revisit only as a deliberate visual change.
- [x] **Disabled.** One recipe, written in the surfaces doc under States: 50% opacity everywhere, and raised roles also flatten to their hairline. Autocomplete's 64% outliers now use 50%.
- [x] **Focus.** Surfaces turn their rim `--ring` (`surfaces.css`), other elements take a 2px ring outline (`base.css`), clipped rows use `focus-inset`, and text entry keeps its caret. Invalid now lives in `surface-flat` after focus. Slider thumbs, OTP slots and video controls keep their halo; checkbox, radio and switch wait for the choice-control item.
