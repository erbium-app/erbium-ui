# 31 — React Native

Reviewed 2026-12-25.

Native support for Erbium UI: a headless package, styled components with their own registry, an app that shows them, and docs under `/docs/native`. See [Current state](#current-state) and [What is left](#what-is-left).

The native registry type-checks its items with the same strict compiler options as the web registry, including explicit overrides and return paths.

## Packages

| Package | Name | What it is |
| --- | --- | --- |
| `packages/react-native` | `@erbium-ui/react-native` | Behaviour without styles, published to npm. Needs only `react` and `react-native`. |
| `packages/core` | `@erbium/core` | Logic without React or a DOM that `react` and `react-native` share. Private: both builds bundle it, code and types. |
| `packages/ui-native` | `@erbium/ui-native` | Styled Uniwind components, served at `/r/native/{name}.json`. |
| `apps/native` | `@erbium/native` | Expo app: a pager of variants for every component, and showcases built from several. |
| `packages/icons` | `@erbium-ui/icons/native`, `/metro`, `/own` | The same icons as data for `react-native-svg`. The Metro helper adds a project's own SVG folder. |
| `packages/fonts` | `@erbium-ui/fonts/native` | Static weights with Arabic merged in, as React Native cannot use the variable font or fall back per script. |

A module moves to `packages/core` when native needs it: number, pagination, relative time, stepper, QR code, tag creation, streaming response, locale and the cascader tree are there. Its code runs in Hermes, which has no `toSorted`, `Intl.RelativeTimeFormat`, `Intl.ListFormat` or `Intl.Locale`; `core/test/engine.test.ts` fails on the first. The math for the web slider, carousel, cropper, message scroller and upload stays in `packages/react` until its port. Position, range and toast logic is native only, as Base UI owns it on the web.

## Decisions

- The conversation and streaming examples play the same typed session snapshots as the web showcase. The native app imports only the scripted session module.

- Names follow the web components. `onPress` replaces `onClick`; there is no hover, hotkey or cursor.
- Chat and media may use packages with native code when they suit us better than our own code. Say why in this file when one is added, and rebuild the development build.
- No dependency on `@rn-primitives`, HeroUI Native or PanelUI, and no code copied from them. They were read for behaviour only.
- Drawer and Sheet are one component, `Drawer`. The primitive holds the state and draws no sheet; the styled one draws it with `@swmansion/react-native-bottom-sheet`, which moves it on the UI thread. It renders inside our own portal rather than the library's, so toasts, nested popups and contexts keep working.
- Pickers open in a `Drawer` as tall as the screen, through `picker-drawer.tsx`. `Combobox` and `Autocomplete` share their parts, and have no popup in the primitive: `useComboboxPopup` connects one.
- Popups unmount when they close. Their layer stays one frame, without touches, so an exit animation can run.
- One portal store decides order, the back button and what a screen reader can reach. `contexts` on a portal carries an app's React contexts into it.
- `Part` merges a consumer's props with its own: handlers run consumer first, styles and accessibility state merge, and state becomes `data-*` for Uniwind's `data-checked:` classes.
- Text does not inherit in React Native. `scoped()` in `ui-native/src/lib/text-scope.tsx` splits a component's `className`: text classes go to the text and icons inside, the rest to the view.
- Controls keep the web's sizes and grow their touch area to 44 points with `hitSlop`.
- Free Uniwind drops `group-*`, `has-*`, child and hover selectors without a warning. `check-classes.mjs` compiles every class for iOS and Android and fails on one that does nothing, resolves to `NaN`, or ignores the reading direction.
- In a `@utility`, write a padding as `calc(var(--spacing) * n)`. A plain length becomes `paddingLeft` and `paddingRight`, which React Native ranks above a caller's `px-*`.

- `StreamingResponse` parses with `@tanstack/markdown`, as the web does, and draws the tree with our own components. `remend` closes unfinished syntax. `react-native-enriched-markdown` and `react-native-streamdown` were passed over: they need native code and cannot draw our components.

## The app

- Every file in `src/examples/<component>` is one full-screen page of that component, with its content in the middle, and one example in the docs. `basic`, `variants` and `sizes` come first, the rest by name. An example centres itself with `self-center` or fills the width.
- `src/components/pager.tsx` holds the pages, the rail and the table of contents. It follows the layout of HeroUI Native's example app; the code is our own.
- A showcase is a whole screen in `src/showcases`, listed in `src/lib/showcases.ts`. Its preview is the live screen, scaled down, so it needs no pictures for light and dark.
- The header switches light and dark on every screen. Following the device and right-to-left are in the settings on the home screen.

- It runs as a development build, since Expo Go has no `@swmansion/react-native-bottom-sheet`. `vp run --filter @erbium/native android` builds and installs it once; after that `start` is enough until a package with native code changes. The app id is `app.erbium.showcase`: `native` is a Java keyword and cannot be part of it.
- A native build needs about 10 GB, and more for iOS.

## Versions

Expo decides which versions work together, so `vp run update` leaves its packages alone (`.tazerc.json`). Raise them with `vp exec expo install --fix` in `apps/native`, build both platforms, and check this table. Everything not listed is at its latest version (December 2026).

| Package | Version | Latest | Why |
| --- | --- | --- | --- |
| `expo` | 58 | 59 is a preview | Move when SDK 59 is stable |
| `react-native`, `@react-native/*` | 0.88.2 | 0.89.1 | The version SDK 58 is built for |
| `react` | 19.3.0 | 19.3.1 | Has to match the renderer inside React Native 0.88.2 |
| `react-native-worklets` | 0.14.3 | 0.15.0 | 0.15 does not compile with `expo-modules-core` 58: it needs `WORKLETS_STABLE_API_TARGET`, which Expo sets from SDK 59 |
| `react-native-reanimated` | 4.8.1 | 4.9.0 | 4.9 needs Worklets 0.15 |

## Differences from the web

- Tooltip opens on a long press. A submenu opens over its menu. Toasts stand in a column at the top.
- No search inside `Menu` or `Select`, no trigger handles, no `SkeletonProvider` or `SkeletonSuspense`.
- `Table` columns need a width or `flex-1`. `Slider` has no marks. A busy `Attachment` pulses instead of drawing a beam.
- `Link` opens a URL. For a screen of the app, pass `onPress` or wrap it in the router's link.
- `OTPField` is one text input under slots that only draw, so a slot in the middle cannot be edited alone. `NumberField` shows plain digits while it is edited and has no scrubbing; Hermes has no `formatToParts` on iOS, so it reads a locale's marks off formatted numbers.
- A segment or tab is as wide as its label. To fill a row, give each one `flex-1`: Yoga stretches a row that fits its content as soon as a child has `grow`.
- `Control.ImageUpload` calls `onPress`; the app opens its own picker.

- `Calendar` counts with `Intl` instead of DayPicker, which draws DOM elements: the locale decides the calendar and the first weekday. Its value is `value`/`onValueChange`, and `null` when empty. It has no week numbers, time zones or several months side by side. `DatePicker` has no typed input. Hermes says `gregory` for Persian, so `calendarOf` corrects it.
- `RelativeTime` is worded in code for English. Another language needs `labels`, or shows the date.
- A rejected submit shakes the whole field, not only its control. `Questionnaire` keeps its answers itself and hands them to `onSubmit`, has no `QuestionnaireSubmit` (Next submits on the last question) and no shortcuts. Form errors are read without Effect, so any Standard Schema works.
- `form.FormError`, the variants and segments of `Meter` and `InputGroupStatus` are on the web only so far.
- There is no `Truncate`: React Native's text has `numberOfLines` and `ellipsizeMode`, which also cuts in the middle.
- `Editable` starts with a press only. `ScrollArea` keeps the platform's scrollbars and fades to a colour, since a mask needs native code. `TextMorph` moves digits and Latin letters; other text changes without moving.
- `CodeBlock` does not highlight, and copies through the app's `onCopy`. `QRCode` has no download part and its overlay fades the code instead of blurring it. `StreamingResponse` has no caret.
- `Drawer` rises from the bottom only, shows its handle by default and has no page indent.
- `ComboboxInput` is the search inside the drawer; the field is `ComboboxTrigger`, and `ComboboxChipsTrigger` replaces `ComboboxChipsInput`. `CommandItem` runs from `onSelect`, since the return key has no press event.

## Notes from the reference projects

- rn-primitives clamps a popup to the screen but never flips it, so it can cover its trigger. Its back handler keeps old closures, and a context menu opened by a screen reader appears at 0,0.
- HeroUI Native shares one global portal. Android needs whole numbers in `accessibilityValue`.
- PanelUI keeps a portal per provider and hides the app behind a modal, which is the model followed here.

## Current state

**Released:** `@erbium-ui/react-native` 0.2.1, `cli` 0.4.1, `icons` 0.1.2 and `fonts` 0.1.1 are on npm, and the registry is live at `/r/native`. The foundation, the primitives and the styled components outside "What is left" are done.

**In use:** emla-dict runs on the published registry and CLI. Its release build works in the Android emulator, in light and mostly in dark.

**Checked:** the full `vp run check` and `registry:check` pass (2026-12-25). 181 primitive tests and 259 component tests render every example in light and dark. A new Expo SDK 58 app, set up from `/docs/native/installation`, installed the 50 components of that time, type-checked and bundled for iOS and Android.

**Seen on Android:** home, cards, inputs, input group, password input, number field, OTP field, segmented control, item, badge, field, alert, alert dialog, button with its loading and error states, the back button and dark mode.

**Never run:** iOS. Only its JavaScript bundle builds; Xcode is not installed on this Mac.

## What is left

In the order to do it. Tick a line in the commit that finishes it.

### 1. Cleanup

- [x] README, CLI guide and agent rules for native.
- [x] Knip reports nothing in the native packages. The rest of its report is unused exports in the website, the docs app and `packages/react`, five development dependencies and `@pierre/diffs` in `packages/showcase`.
- [x] Tests for the native icon and font files.

### 2. Check on Android

- [ ] Form, questionnaire, calendar and date picker.
- [ ] Pagination, stepper, tags, QR code and relative time.
- [ ] Streaming response, code block and text morph.
- [ ] Editable and scroll area.
- [ ] Popup positions near each edge, and gestures.
- [ ] Right-to-left.
- [ ] TalkBack, with focus moving into a popup and back.
- [ ] Screenshots or video from the app for the docs.

### 3. Chat

- [ ] Message scroller.
- [x] Composer and Trace. Session actions, controlled native text and folded rows. Rich editing and local queue management remain host concerns.
- [ ] Carousel.
- [ ] The undecided AI chat components below, once agreed.

### 4. Media

- [ ] Upload and attachment manager. The app supplies its own file picker.
- [ ] Cropper.
- [ ] Selection popover.
- [ ] The undecided media components below, once agreed.

### 5. iOS

- [ ] Install Xcode, then build `apps/native`. It needs more than 10 GB.
- [ ] Go through every component, then popups, gestures, right-to-left and VoiceOver.
- [ ] On a real phone: codes filled in from a message, and password suggestions.

### 6. Other setups

- [ ] An app without Expo.
- [ ] The version floors for Reanimated, worklets and SVG in `build-registry.mjs`.

## Undecided

**Web components without a decision.** The suggestions are not agreed yet.

| Group | Components | Suggestion |
| --- | --- | --- |
| AI chat | approval, context meter, matrix, composer queue, requests, stash and tools | Port after the composer |
| Media | lightbox, video player | Port |
| Small | copy button, border beam, step indicator, theme toggle | Port the ones chat needs |
| Data and code | filters, data table, file tree, diff view, file view, code panel | Wait until an app needs them |
| Desktop | app shell, block editor, reference preview | Web only |

**Decided, web only:** csp provider, hover card, icon sprite, kbd, menubar, navigation menu, resizable, workspace, sidebar, table of contents, dropzone, inline reference.

## Known problems

- Expo's `fetch` (58.1.5) can miss a failure that arrives at once, so a button waiting for it keeps loading. Seen on Android when a release build calls an `http://` address, which the system blocks. A refused connection fails as it should.

## Releasing

- Raise a package's version in the first commit after its publish, run `vp run release` before pushing to `main`, and confirm with `vp run release:check`.
- Use the `native` scope for commits that belong only in the native changelog, as in `feat(native): …`.
