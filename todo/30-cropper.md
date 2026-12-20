# Cropper research and design

Status: proposal for review. No production code written.

**Who this is for.** A new implementer should be able to read this document alone and know what to build, why each piece exists, which upstream file to study for each algorithm, and what "done" means.

**How to read it**

| If you need… | Read |
| --- | --- |
| The decision and the shape of the whole design | §1, then the API in §5 and the behaviour spec in §6 |
| The evidence behind a decision, with exact upstream file/line references | §2 (per-library findings) and §2.7 (which algorithm/pattern to borrow from where) |
| The conventions every part must follow in this repo | §3 (Base UI + erbium + component-authoring checklist) |
| The build-vs-adopt trade-off and size/cost estimates | §4 |
| Types, parts, props, hooks, styling hooks, output helpers, examples | §5 |
| Pointer, pinch, wheel, keyboard, resize, mobile, a11y, SSR rules | §6 |
| Avatar/upload/Dialog/cover/free-form integration examples | §7 |
| Unknowns to settle and the ordered build plan | §8, §9 |

**Citation convention.** Library paths are relative to `/Volumes/AlirezaDev/Codes/Packages/` (`diceui/…`, `react-image-crop/…`, `react-easy-crop/…`, `react-advanced-cropper/…`, `zag/…`, `base-ui/…`, `coss/apps/origin/…`). Repo paths are relative to the erbium-ui root. Anything not confirmed by code is marked "inferred".

---

## 1. Summary and recommendation

**Recommendation: own it.** Write a headless primitive in `packages/react/src/cropper` and a styled wrapper plus small controls in `packages/ui/src/components/cropper.tsx`, with no new runtime dependency. Borrow only formulas and patterns (MIT, attributed) from `react-easy-crop`, Dice UI and, for resizable-selection behaviour, zag / `react-advanced-cropper`.

The primitive is **general-purpose**, not avatar-specific, and its API is deliberately small: **composition chooses the crop model, state is one controlled value, and everything else is parts, CSS or actions**.

| Variant (chosen by the overlay part you render) | Crop model | Primary use | Interaction |
| --- | --- | --- | --- |
| `<Cropper.Frame>` | **Fixed crop window**; media pans/zooms underneath; crop always fills the window at `aspectRatio` (or the viewport's shape when omitted) | Avatar (1:1, rounded), cover/banner (16:9, 3:1), upload presets | Drag/wheel/pinch changes the crop (pan/zoom); no handles |
| `<Cropper.Selection>` | **Resizable crop rectangle** over a workspace showing the media; aspect free or locked; 8 handles, move, minimum size | Free-form editing, rectangular presets over a zoomable workspace, product/card images | Drag box to move, handles to resize, drag outside to pan the workspace, wheel/pinch zooms the workspace |

There is **no `mode` prop**: rendering `Cropper.Frame` or `Cropper.Selection` selects the variant, with shared internals, one value shape, one keyboard model, one accessibility shell and one output helper. Both variants use the same resolution-independent value (crop rectangle in oriented natural pixels + rotation + flips).

Why own it:

- None of the existing packages covers both models cleanly. `react-easy-crop`/Dice UI are fixed-frame only (class-based / cache-heavy respectively); `react-image-crop`/`react-advanced-cropper`/zag are resizable-crop-first with no Base UI conventions, no video (zag), old class APIs (advanced-cropper), or no a11y (advanced-cropper/easy-crop).
- The hard part is not feature count, it is **predictable geometry and interaction**: pointer capture, pinch re-baselining, zoom-to-point, aspect-locked resizing, rotation/flip remapping, clamping and resize stability. Those are pure functions we can test exhaustively and reuse for both variants.
- A 1,800-line Dice UI fork or a 3,000-line zag machine would cost more to wrap, style and maintain than the ~1,300–1,700 lines proposed here.

### 1.1 API minimalism contract

Every API decision below follows this checklist (expanded in §2.6 / §3):

- **Composition over mode flags**: `Frame` vs `Selection` are explicit variants; `Handles`/`Handle` are children; `Description` carries instructions as children.
- **One state contract**: `value` / `defaultValue` / `onValueChange` / `onValueCommitted` (Base UI style, with reason/event/cancel details). Workspace zoom/pan is presentation state (like scroll position), exposed read-only via `useCropper().state.zoom` and changed through `actions.setZoom`; there is no `view` prop or `mode` prop.
- **No tuning knobs**: keyboard step, zoom step and wheel sensitivity are fixed constants; custom controls call `setZoom`, `setValue`, `rotate`, `flip`, `reset`. No `zoomStep`, `zoomSpeed`, `keyboardStep`, `wheelZoom`, `shape`, `minSize`/`maxSize` objects, `instructions` props. Wheel opt-out is composition: a consumer `onWheel` on Viewport that calls `preventDefault()`.
- **Visual variants are styling, not props**: circle crop is `className="rounded-full"` on `Frame`/`Selection` plus the `shape` option of the output helper; the primitive has no `shape` prop.
- **Data attributes and CSS variables for styling state**, never state-specific className props or extra data props (building-components `data-attributes` reference).
- **React best practices**: pure core functions outside React; derived/clamped state computed during render, not in effects; high-frequency gesture data in refs (pointer map, baseline, cached rect); `useEventCallback`-equivalent (`useStableCallback` / `useEffectEvent`) for native listeners and ResizeObserver; stable callbacks; no module-level mutable state or DPR; no custom external store; no `forwardRef`; zero dependencies.
- **Base UI conventions**: `useRender`, `mergeProps`, `render` prop, state-function `className`/`style`, `ref` as prop, namespaced parts, errors via `missingContext`, `useControlledState` + `createChangeDetails` (see §3).

### 1.2 Final API at a glance

| Surface | Items |
| --- | --- |
| Root props | `value`, `defaultValue`, `onValueChange`, `onValueCommitted`, `aspectRatio`, `minSize`, `minZoom`, `maxZoom`, `disabled`, `readOnly`, `getAnnouncement` (+ element props, `render`, `ref`, `className`, `style`) |
| Parts | `Root`, `Viewport`, `Image`, `Video`, `Frame`, `Selection`, `Handles`, `Handle`, `Description` |
| Value | `{ crop: { x, y, width, height }, rotation: 0 \| 90 \| 180 \| 270, flipX, flipY }` in oriented natural pixels |
| `useCropper()` | `{ state, actions }` — same shape as `useCarousel()` |
| State | `value`, `crop`, `zoom`, `mediaSize`, `boxSize`, `interaction`, `ready`, `disabled`, `readOnly`, `aspectRatio`, `minZoom`, `maxZoom` |
| Actions | `setValue`, `setZoom`, `rotate`, `flip`, `reset` |
| Output | `getCroppedBlob(source, crop, options?)`, `getCroppedCanvas(...)`; options `type`, `quality`, `maxSize`, `shape` |
| Size target | ~1,300–1,700 lines primitive TS excluding tests, ~5–7 kB min+gzip component entry + ~1 kB output helper, 0 new dependencies; UI layer ~200–300 lines + a small CSS file |

---

## 2. Findings per library

### 2.0 Dice UI Cropper (the baseline spec)

Source: `diceui/docs/content/docs/components/base/cropper.mdx` and `diceui/docs/registry/bases/base/ui/cropper.tsx` (1,807 lines; MIT).

- **Parts / API**: `Cropper`, `CropperImage`, `CropperVideo`, `CropperArea` (`cropper.tsx:13-17, 1472-1800`). Root carries everything: `crop`, `zoom`, `minZoom=1`, `maxZoom=3`, `zoomSpeed`, `rotation`, `keyboardStep=1`, `aspectRatio=4/3`, `shape`, `objectFit`, `allowOverflow`, `preventScrollZoom`, `withGrid`, and six `on*Change` callbacks (`cropper.tsx:382-408`). Docs cover parts, keyboard table, mouse/touch gestures, performance claims and four object-fit modes (`cropper.mdx:51-69, 135-212`).
- **Architecture**: Custom external store (`StoreContext` + `useSyncExternalStore`) plus config context (`cropper.tsx:317-380`). Base UI-flavoured (`useRender`, `mergeProps`, `useIsoLayoutEffect`, `useMergedRefs`, `useValueAsRef`) but not Base UI-shaped: `crop`/`zoom`/`rotation` are "controlled-ish" with parameter defaults, no `defaultValue`, no uncontrolled/controlled warning (`cropper.tsx:409-437, 594-655`); callbacks have no details or cancel.
- **Crop model**: Fixed crop frame with media moving underneath; frame from `getCropSize(mediaSize, container, aspect, rotation)` using rendered "contain" size (`cropper.tsx:154-184`); state is pixel crop offset + zoom + rotation. Resize recomputes sizes and clamps (`cropper.tsx:1537-1560, 1658-1681`); crop position is not normalised.
- **Zoom**: Wheel (native passive:false, `cropper.tsx:1083-1123, 1262`) and pinch (`:951-993`); zoom-to-point in `onZoomChange` (`:842-875`); clamped. Keyboard has no zoom keys, only arrows moving crop (Shift = 20%) (`:1145-1190`; `cropper.mdx:142-164`).
- **Rotation / flip**: Free rotation only, via prop, pinch rotation and Safari `gesturechange` (`:975-982, 1004-1008, 1024-1045`). No flip.
- **Shapes**: `rectangle | circle` via cva classes only (`:1720-1743`); four `objectFit` modes (`:1338-1470`).
- **Touch/mobile**: Mouse + touch events on document with `{capture:true, passive:false}`; wheel passive:false; Safari `gesturestart` preventDefault; `touch-action: none` left to consumer CSS; not Pointer Events, no `setPointerCapture`, no pointercancel handling; manual two-finger pan/zoom/rotate (`:946-1045, 1213-1259`).
- **Responsiveness**: `ResizeObserver` on root, first callback skipped, recompute deferred with `requestIdleCallback`/`setTimeout(16)` (`:1537-1560, 1658-1681`). Pixel state, so resize re-clamps.
- **Output**: `croppedAreaPercentages` + `croppedAreaPixels` via `onCropAreaChange` (RAF-throttled) and `onCropComplete` (`:476-574, 221-315`); no canvas/blob helper (`cropper.mdx:177-194` shows server-side example only).
- **Performance claims**: Module-level LRU maps (200 entries) for rotation size, crop size, clamp and cropped area with quantisation (`:53-112, 134-315`); `DPR` captured once at module load (`:54`); RAF throttling for drag/pinch/area-change (`:477, 908, 966`); optional `snapPixels` (`:1465-1467`). The underlying math is a few multiplications/clamps per event; the caches add key strings and invalidation risk for no measurable win at one cropper.
- **Accessibility**: Root `tabIndex=0`; arrows move crop, Shift finer; no roles/labels/announcements in the primitive; docs list keys/gestures only (`cropper.mdx:135-174`).
- **Keep / drop**:
  - Keep: fixed-frame model and frame sizing, zoom-to-point formula, mid-gesture multi-touch, video defaults (`autoPlay/playsInline/loop/muted/controls=false`), optional grid/circle as styling.
  - Drop: LRU/quantisation/RAF caches, module-level DPR/snapPixels, four object-fit modes, `allowOverflow`, `withGrid` prop, free rotation/Safari rotation, custom store, callbacks without uncontrolled/default and details, mouse/touch document listeners, single-file shape.

### 2.1 react-image-crop (v11.1.2, ISC)

Source: `react-image-crop/src/ReactCrop.tsx`, `src/utils.ts`, `src/addons/browserCrop.ts`, `src/ReactCrop.scss`.

1. **Architecture**: Single class component (`ReactCrop.tsx:97`) plus pure helpers; props-only API (`:38-90`); no parts/context; `cropToCanvas`/`cropToImg` helpers (`browserCrop.ts:5-84`).
2. **Crop model**: Crop rectangle over arbitrary children (`:55-57, 816-818`), pixels or percent (`types.ts:6-20`); min/max size, aspect, `circularCrop` SVG ellipse mask (`:819-844`), rule-of-thirds, custom selection addon. Free-form model; no fixed-frame zoom/pan.
3. **Zoom**: None.
4. **Rotation/flip**: None in the editor; only output helper `cropToCanvas` accepts scale/rotate (`browserCrop.ts:5-55`).
5. **Shapes/aspect**: `aspect` locks crop ratio; `circularCrop` masks with ellipse (oval if aspect ≠ 1, `:58-59`); resize math in `containCrop` (`utils.ts:123-243`).
6. **Touch/mobile**: Pointer Events on handles with document `pointermove/up/cancel` capture+passive:false (`ReactCrop.tsx:35, 179-201, 203-321`); single pointer only, no pinch; `touch-action:none` in CSS (`ReactCrop.scss:61-74`).
7. **Responsiveness**: `getBoundingClientRect()` per move (`:148-157`); `resizeObserver` field declared/disconnected but never instantiated (`:139, 173-175`) — percent crop is the resize-stable option (README lines 100-112).
8. **Output**: Caller produces canvas/Blob; `cropToCanvas`/`cropToImg` use `devicePixelRatio`, support rotation (`browserCrop.ts`).
9. **Accessibility**: Selection `role="group"` `tabIndex=0` arrow-key move; 8 handles `role="button"` with labelled instructions and arrow-key resize; steps 1/10/100px (`:102-104, 363-471, 677-772`); overridable labels.
10. **Controlled vs uncontrolled**: Fully controlled `crop` + required `onChange` (`:60-61, 76-77`; README); `onComplete` on interaction end (`:79`).
11. **Cost**: no deps, peer React ≥16.13.1, dev React 19, published Jun 2026. Measured ~4.5 kB min+gzip JS + 1.1 kB gzip CSS; ~1,535 source lines incl. CSS; CSS import required.
12. **Styling**: Prescriptive class names/CSS, className/style pass-through; not headless.

### 2.2 react-easy-crop (v6.2.5, MIT)

Source: `react-easy-crop/src/Cropper.tsx`, `src/helpers.ts`, `src/styles.css`, `src/types.ts`.

1. **Architecture**: Single class component (`Cropper.tsx:101`) + pure helpers; no parts; exports `Cropper` and initial-crop helpers (`index.ts:1-10`).
2. **Crop model**: Fixed crop frame (`cropSize` state) centred over media; `crop` = media translate offset in container pixels + `zoom` + `rotation`; circle/rect and grid are CSS classes (`Cropper.tsx:31-82, 884-984`; `styles.css:41-81`). The reference for our `frame` mode.
3. **Zoom**: Wheel via `normalize-wheel` (`zoom - pixelY*speed/200`, `:634-662`), pinch around midpoint (`:605-632`), controlled zoom, `minZoom=1`, `maxZoom=3`, `zoomSpeed=1`; zoom-to-point in `setNewZoom` (`:664-708`).
4. **Rotation/flip**: Free rotation prop and pinch/gesture (`:627-630`), `rotateSize` bounding box (`helpers.ts:277-284`); no flip.
5. **Shapes/aspect**: `aspect` default 4/3, `cropSize`, `cropShape: rect | round` via border-radius (`styles.css:53-55`), grid pseudo-elements (`styles.css:57-81`), four `objectFit` modes (`Cropper.tsx:352-371, 397-429`); no output masking.
6. **Touch/mobile**: Mouse + touch events, not Pointer Events (`:488-532`); document listeners; container `touch-action:none`; native wheel passive:false (`:168-170`); `touchmove` passive:false for iOS (`:512, 524-532`); iOS `gesturestart/change/end` (`:534-561`); no `setPointerCapture`/pointercancel.
7. **Responsiveness**: `ResizeObserver` skipping first callback (`:261-274`), fallback window resize (`:164-167`); on resize rescales pixel `crop.x/y` by previous/new crop size (`recomputeCropPosition`, `:765-805`) and debounces callbacks 250 ms (`:29, 807-818`). This is the pitfall our natural-pixel crop avoids.
8. **Output**: No canvas helper; reports `croppedAreaPercentages` + `croppedAreaPixels` from `computeCroppedArea` (`helpers.ts:84-164`) via `onCropComplete`/`onCropAreaChange` (`Cropper.tsx:710-763`); initial crop helpers (`helpers.ts:180-258`).
9. **Accessibility**: Frame `tabIndex=0` (`:970`), arrow keys move crop, Shift 0.2× (`:820-878`); no roles/names/zoom/rotate keys.
10. **Controlled vs uncontrolled**: Fully controlled pixel `crop`, `zoom`, `rotation` (`:31-82, 102-119`); no defaultValue/onValueChange.
11. **Cost**: MIT, peer React ≥16.4 (dev React 18; React 19 likely, inferred), published 6.2.5 Nov 2026. One dep `normalize-wheel`. Measured ~6.3 kB gzip JS incl. injected CSS + ~1.7 kB gzip dep; CSS file 0.6 kB gzip. Auto-injects CSS (`README.md:88`, `Cropper.tsx:175-183`).
12. **Styling**: Prescriptive `reactEasyCrop_*` classes + `classes`/`style` overrides + raw CSS string injection; not fully headless.

### 2.3 react-advanced-cropper (local 0.20.2; npm latest 0.20.1; MIT)

Source: `react-advanced-cropper/src/…`, wrapping `advanced-cropper` (~0.17.1).

1. **Architecture**: React wrapper (`AbstractCropper.tsx:101-196`) around `advanced-cropper`'s `AbstractCropperInstance` + algorithms (`instance/CropperInstance.ts:14-45`, `hooks/useAbstractCropper.ts`). Large surface: `Cropper`, `FixedCropper`, stencils, `BoundingBox`, previews, wrappers, hooks + re-exported core (`src/index.ts:1-57`). Imperative ref API (`getCanvas`, `getCoordinates`, `rotateImage`, `flipImage`, `zoomImage`, …; `AbstractCropper.tsx:42-72`).
2. **Crop model**: Mutable stencil (crop rect) over a background image with 8 resize handlers and lines (`components/service/BoundingBox.tsx`), or `FixedCropper` with fixed stencil (`FixedCropper.tsx:26-47`). Supports free, fixed-size, aspect/size constraints, three cropper types (README). **The reference architecture for our two models**: boundary/viewport + image transforms + stencil coordinates (`useAbstractCropper.ts`, `AbstractCropper.tsx:161-195`).
3. **Zoom**: Wheel via native listener (`TransformableImage.tsx:117-135, 240-242`), touch pinch via `touchesToImageTransform` (`:73-86, 136-174`), image transforms + auto-zoom/transitions (`useAbstractCropper.ts:170-176`).
4. **Rotation/flip**: `rotateImage`/`flipImage` (`AbstractCropper.tsx:49-50`), optional touch rotate (`TransformableImage.tsx:52-59`, default false), EXIF orientation check (`useCropperImage.ts:17-72`, `useAbstractCropper.ts:45`).
5. **Shapes/aspect**: Rectangle and circle stencils (`CircleStencil.tsx`, `RectangleStencil.tsx`); aspect/size restrictions in core settings (`FixedCropper.tsx:16-46`).
6. **Touch/mobile**: Mouse/touch/wheel native listeners on window/container with passive:false (`TransformableImage.tsx:206-243`), debounced end (`:70, 88-101`), `preventDefault` by default (`:103-115`). Not Pointer Events; class component.
7. **Responsiveness**: `useWindowResize` listens to window resize/orientationchange only (`hooks/useWindowResize.ts`), then `refreshCropper()` re-stretches the boundary (`useAbstractCropper.ts:94-116, 170-172`). State includes pixel boundary/coordinates; no ResizeObserver.
8. **Output**: Built in: `getCanvas(options)` via core `drawCroppedArea` into two canvases (`CropperCanvas.tsx:8-34`, `useAbstractCropper.ts:155-162`); `getCoordinates()`.
9. **Accessibility**: No keyboard/roles/ARIA in `src/` (grep). Pointer-only — we must do better.
10. **Controlled vs uncontrolled**: Settings-driven + imperative ref; no `value`/`defaultValue` contract; `forwardRef` + class components.
11. **Cost**: MIT, peer React ≥16.8 (dev types 17), README calls it beta. Deps `advanced-cropper`, `classnames`, `tslib` (`package.json:88-93`). Measured React layer ~10.7 kB gzip + core ~15.5 kB + CSS ~1.8 kB (~28 kB before small deps); ~3.5k React lines + core package.
12. **Styling**: Global CSS/theme imported (`src/index.ts:56-57`; 12.6 kB raw) with `advanced-cropper__*` classes; replacement props exist but global CSS is default. Not headless.

### 2.4 @zag-js/image-cropper (v1.49.5, MIT)

Source: `zag/packages/machines/image-cropper/src/…` (machine + connect + utils ~3,053 lines) + adapters in `zag/packages/frameworks/react`.

1. **Architecture**: Framework-agnostic state machine (`machine.ts:39`) + `connect` prop getters (`connect.ts:43-421`) + anatomy (`anatomy.ts:3`: root, viewport, image, selection, handle, grid). 5 `@zag-js/*` deps; needs `@zag-js/react` or a custom store. **The reference for selection/handle/keyboard/resize semantics.**
2. **Crop model**: Resizable crop selection over an image that can pan/zoom/flip; 8 handles + move (`connect.ts:297-400`); optional `fixedCropArea` disables crop resize/move and arrows pan image (`connect.ts:235, 356-361`; machine guards `:269-275`). Default crop 80% viewport or full aspect-fit when fixed (`utils/crop.ts:611-653`); circle forces aspect 1 (`utils/crop.ts:592-595`). Crop stored in viewport pixels and scaled on resize.
3. **Zoom**: Wheel native passive:false (`machine.ts:890-909`), pinch via touch events (`:911-931, 654-690`), keyboard `+`/`-` (`connect.ts:336-351`); zoom-to-point and clamping in `updateZoom` (`:533-635`); controlled `zoom`/`defaultZoom`, `minZoom=1`, `maxZoom=5`.
4. **Rotation/flip**: `rotation` + `flip` controlled/uncontrolled (`props.ts:17-29`, `types.ts:119-139`); imperative `setRotation`/`rotateBy`/`flip*` (`connect.ts:94-151`); export applies transforms (`dom.ts:69-94`, `utils/transform.ts`).
5. **Shapes/aspect**: `cropShape: "rectangle" | "circle"`, `aspectRatio`, min/max width/height (`types.ts:84-113`); shape as data attribute (`connect.ts:314-325`); consumer styles mask.
6. **Touch/mobile**: Pointer Events for drag/pan/handles with document `pointermove/up` (`machine.ts:865-880`, `connect.ts:242-259, 327-335`) — no `setPointerCapture`; separate touch listeners for pinch (`machine.ts:911-931`); viewport `touchAction:none`, `userSelect:none` inline (`connect.ts:239-240`); ignores secondary touch while pinching (`connect.ts:68-73`).
7. **Responsiveness**: `ResizeObserver` on viewport (`machine.ts:882-888`); scales crop rect by viewport ratio then constrains (`:752-810`) — crop is viewport-relative.
8. **Output**: `getCroppedImage({type, quality, maxSize, output})` (`connect.ts:170-189`, `dom.ts:69-94`) and `getCropData()` returning bounds, corners, outputSize, rotate/flip (`connect.ts:153-168`, `types.ts:264-310`); uses canvas `toBlob`/`toDataURL`.
9. **Accessibility**: Root `role="group"` + labels/description/live region (`connect.ts:191-225`); selection `role="slider"` with values/instructions, keyboard move/resize/pan/zoom, handles hidden (`connect.ts:297-400`); localisable translations (`:21-41`). `role="slider"` on a 2D selection is non-standard.
10. **Controlled vs uncontrolled**: Good for zoom/rotation/flip; `crop` internal with `initialCrop` + `onCropChange` only (`props.ts:5-36`).
11. **Cost**: MIT, very active (Dec 2026), image only. 56 kB npm tarball for the machine, 3k source lines + 5 packages + adapter; inferred ~20–35 kB gzip. SSR-safe machine.
12. **Styling**: Headless via `data-scope`/`data-part` + inline essentials; consumer writes all CSS. Not React-first/Base UI-shaped.

### 2.5 @origin-space/image-cropper (v0.1.9, MIT) and coss/origin examples

`@origin-space/image-cropper` is what coss wraps (`coss/apps/origin/package.json:10`, `registry.json:170`). Findings from npm tarball 0.1.9 (`dist/index.mjs`, `dist/index.d.ts`) and coss wrapper/examples.

- **Architecture**: One React context exporting `Cropper.Root/Image/CropArea/Description`. Root takes an `image` URL (preloaded with `new Image()`), measures a centred crop area with `cropPadding=25` and `aspectRatio=1` via `ResizeObserver`, renders children.
- **Crop model**: Fixed crop area centred in container; image wrapper covers crop area; no resizable crop box, no video.
- **Zoom/touch**: Wheel, pinch, touch/mouse drag, arrow keys pan (`keyboardStep=10`), `minZoom=1`, `maxZoom=3`, `zoomSensitivity=0.005`; `zoom` controlled only; offset stored in pixels.
- **Output**: `onCropChange(area | null)` gives pixel rect relative to original image; no canvas helper.
- **A11y**: Requires `Cropper.Description` child (warns without); crop area `role="slider"` with aria values/text, focusable; no labelled handle parts.
- **Styling/parts**: Headless; coss wrapper adds Tailwind classes and `data-slot`s (`registry/default/ui/cropper.tsx:4-67`), `object-cover` image, shadow mask. No `render` prop or `data-*` state.
- **Cost**: MIT, ~3.8 kB gzip measured, no deps, published 0.1.9 May 2025; React 19 compatibility inferred.
- **coss examples**: comp-554–564 cover basic, 16:9, mask colours, full-size, rounded, zoom slider, zoom limits, crop-data output and image preview. comp-554 (`registry/default/components/comp-554.tsx`) is the useful one: avatar upload in a Dialog with `useFileUpload`, zoom slider, and a hand-written `getCroppedImg` canvas helper with `toBlob("image/jpeg")` (`:28-70`), blob URL cleanup (`:140-190`). comp-564 repeats the helper. Keep: Dialog shell, Avatar preview, object URL lifecycle, slider bound to zoom. Do not copy: per-example canvas helpers, example-local upload hook, pixel-only crop state, no controlled crop value.

### 2.6 Composition patterns, React best practices and component authoring

Applied rules (from `vercel-composition-patterns`, `vercel-react-best-practices`, and `building-components` skills in `.agents/skills/`):

- **Compound components + shared context** (`architecture-compound-components`): `Root` provides `{ state, actions }`; parts and `useCropper()` read it. `Frame` vs `Selection` are explicit variants (`patterns-explicit-variants`) instead of a `mode` prop or a boolean soup; `Handles`/`Handle` and `Description` are composed as children (`patterns-children-over-render-props`).
- **Lift state into provider / generic context** (`state-lift-state`, `state-context-interface`): Root owns the crop value and workspace view; controls anywhere inside Root read `useCropper()` and call actions. The context interface is just `{ state, actions }` (matching `useCarousel()` in this repo); no separate injectable store is needed for a local widget, and the interface leaves room for a custom provider later.
- **Explicit variants over boolean props** (`architecture-avoid-boolean-props`): no `mode`, `shape`, `wheelZoom`, `allowOverflow`, `snapPixels`, `withGrid`, `objectFit` modes, `preventScrollZoom`. Visual variants are classes/CSS; behavior variants are parts; opt-outs happen by handling events (`onWheel` calling `preventDefault`) or by not rendering a part.
- **Children over render props** (`patterns-children-over-render-props`): `Description` takes children, `Frame`/`Selection` take grid/guide children, `Handles` renders handles; Base UI's `render` prop remains only for element replacement.
- **React 19 APIs** (`react19-no-forwardref`): `ref` is a normal prop via `useRender`; `React.use(Context)` instead of `useContext`; `useStableCallback`/`useEffectEvent` for native listeners; no `forwardRef`. Actions/`useOptimistic`/`useSyncExternalStore` do not apply: crop state is synchronous; Dice UI's external store is the complexity we avoid.
- **React best practices**: pure math in `core.ts` outside React; derive clamped geometry during render rather than syncing via effects (`rerender-derived-state-no-effect`); keep transient gesture data (pointer map, start snapshot, cached viewport rect) in refs, not state (`rerender-use-ref-transient-values`); event handlers stable (`advanced-event-handler-refs`); avoid inline component definitions; keep modules free of shared mutable state/DPR (`server-no-shared-module-state`); split output helpers into a separate module so they tree-shake (`bundle-barrel-imports`, `bundle-conditional`).
- **Component authoring principles** (`building-components`): semantic HTML first; accessible by default (focus, keyboard, roles, live region); restyle via data attributes/CSS variables/className, not state-specific props; lightweight and transparent (zero deps, small readable files); docs cover anatomy, parts, accessibility and customisation.
- **Platform features**: Pointer Events + `setPointerCapture` replace document mouse/touch listeners (`pointerId` map for pinch, `pointercancel`/`lostpointercapture` cleanup); `touch-action: none` on Viewport, Selection and Handles; `ResizeObserver` on Viewport; `aspect-ratio` for frame CSS; `HTMLCanvasElement` + `canvas.toBlob` for output (no DPR multiplication; OffscreenCanvas unnecessary for a one-shot action; `createImageBitmap` optional for app-side file decoding); Base UI/erbium `Dialog` for dialogs (focus trap, scroll lock, hotkey suspension); no inertia/animations in the primitive (reduced-motion safe by default).

### 2.7 Implementation inspiration map

Use this table while building; each row names the behaviour, the best upstream reference, and where this design resolves it.

| To implement | Study | Take | Leave behind | Spec here |
| --- | --- | --- | --- | --- |
| Frame geometry, cover/zoom-to-point, crop output percentages→pixels | `react-easy-crop/src/helpers.ts:7-164, 277-291`; `react-easy-crop/src/Cropper.tsx:664-708`; `diceui/docs/registry/bases/base/ui/cropper.tsx:134-315, 842-944` | `getCropSize`, zoom-at-point target math, clamped position | pixel state rescaled on resize; LRU/quantisation/RAF caches; free rotation | §5.2 (`frame` geometry), §6.2 |
| Fixed-frame part structure, render prop, Base UI hooks | `diceui/docs/registry/bases/base/ui/cropper.tsx:3-11, 700-710, 1314-1807` | `useRender`/`mergeProps` usage, media defaults, grid/circle as styling | custom store, 1,807-line file, mouse/touch documents | §3, §5.3–5.4 |
| Resizable selection, 8 handles, aspect lock, min size, resize algorithms | `zag/packages/machines/image-cropper/src/connect.ts:297-400`; `…/utils/crop.ts` (constrain/resize/clamp, aspect clamping); `react-image-crop/src/utils.ts:123-243` (`containCrop`, `nudgeCrop`) | handle positions/names; opposite-anchor resize; aspect-locked clamping; min rules | viewport-pixel crop state; role="slider" on 2D box; document listeners | §5.2 (`selection` geometry), §6.1–6.2 |
| Two-model state architecture (boundary + image transform + stencil) | `react-advanced-cropper/src/components/AbstractCropper.tsx:42-196`; `hooks/useAbstractCropper.ts`; `react-advanced-cropper/src/components/service/TransformableImage.tsx:117-243`; core `advanced-cropper` state/service | separation of view/transform vs crop rect; fixed vs resizable stencil; canvas output through transforms | global CSS/theme, settings/ref-only API, no keyboard/a11y, window-resize only | §5.2–5.4, §6.3 |
| Rotation/flip remap and output transforms | `zag/…/src/utils/transform.ts`; `zag/…/src/dom.ts:69-94`; `react-image-crop/src/addons/browserCrop.ts:5-55`; `react-advanced-cropper/src/components/service/CropperCanvas.tsx` | rotate/flip-aware crop corners/export; canvas draw order from centre | free-angle rotation (out of scope), per-format branches | §5.2, §5.6 |
| Keyboard model and announcements | `react-image-crop/src/ReactCrop.tsx:363-471, 677-772`; `zag/…/connect.ts:21-41, 336-373` | arrow nudge, Shift/Ctrl steps, Alt+arrow resize, `+/-` zoom, labelled instructions, localisable announcement formatter | 8 focusable handle tab stops; `aria-valuenow` as x-only slider | §6.4 |
| Pointer capture, pinch, wheel, mobile | none of the libraries use Pointer Capture; borrow native wheel passive:false from `react-easy-crop/src/Cropper.tsx:168-170, 634-662` and the Safari `gesturestart` guard from `:280-281, 534-561`; pinch math follows `react-easy-crop/src/Cropper.tsx:605-632` and `zag/…/machine.ts:654-690` | gesture baselines, midpoint pan + distance ratio, wheel normalisation, `touch-action:none` | document-level listeners, touch+mouse dual paths, pinch rotation | §6.1–6.3 |
| Output helper | `react-image-crop/src/addons/browserCrop.ts`; `zag/…/dom.ts:69-94`; coss `comp-554.tsx:28-70` as a cautionary minimal helper | draw rotated/flipped image centred, copy crop rect, `toBlob`, max size | per-example duplicated helpers, DPR multiplication | §5.6 |
| Dialog/avatar/upload composition | `coss/apps/origin/registry/default/components/comp-554.tsx`; erbium `packages/ui/src/components/dialog.tsx`, `avatar.tsx`; `packages/ui/src/blocks/dropzone.tsx` | Dialog shell, Avatar preview, object URL cleanup, Slider bound to zoom, Dropzone/upload store | `useFileUpload` example hook; inline canvas helper | §7 |
| Base UI/erbium conventions | `base-ui/packages/react/src/slider/**`; `packages/react/src/slider/parts.tsx` (erbium repo); `packages/react/src/internal/*`; `packages/react/src/carousel/parts.tsx` (`useCarousel` `{ state, actions }`) | namespace parts, `useRender`, `mergeProps`, data attrs, `useControlledState`, change details, context errors | Base UI's per-part DataAttributes modules (erbium documents attrs instead) | §3 |

---

## 3. Base UI conventions checklist

Evidence: Base UI `slider`, `avatar`, `use-render`, `merge-props`, `utils`; erbium `slider` and `carousel`; `building-components` skill.

| Convention | Base UI / skill evidence | What our cropper does |
| --- | --- | --- |
| Part naming and layout | `base-ui/packages/react/src/slider/index.parts.ts`; `slider/index.ts` exports `* as Slider` + types; one folder per part with context, data attrs, tests | Erbium flat-file primitive: `Cropper.Root/Viewport/Image/Video/Frame/Selection/Handles/Handle/Description` exported from `client.ts`; types in `index.ts`; pure math in `core.ts`; `output.ts` separate; state attrs set with `dataFlag` (`internal/dom.ts`) and documented. |
| `render` prop and `useRender` | `base-ui/packages/react/src/use-render/useRender.ts`; `internals/useRenderElement.tsx`; `utils/resolveClassName.ts`, `resolveStyle.ts` | Every part uses public `useRender` + `mergeProps` (as erbium Slider/Dropzone/Image/Carousel do). `ref` as prop; `className`/`style` strings/objects/functions of state. |
| `mergeProps` | `merge-props/mergeProps.ts:17-45`: handlers right-to-left with `preventBaseUIHandler`; className concat; style merge; refs not merged | Internal props first, consumer second (`mergeProps(internal, props)`) so consumer handlers run first and can prevent default (this is how `onWheel` opts out of wheel zoom); essential layout/transform styles win by order and are documented. |
| State attributes | `internals/getStateAttributesProps.ts`: truthy state key `k` → `data-k` lowercase, `true` → `""`, custom mapping to set/omit | `data-mode` (derived from the rendered overlay part, not a prop), `data-interaction`, `data-dragging`, `data-pinching`, `data-ready`, `data-disabled`, `data-readonly`, `data-rotation`, `data-flip-x/y`, `data-position` on handles; numeric geometry via CSS variables. |
| Controlled vs uncontrolled | `base-ui/packages/utils/src/useControlled.ts` (`controlled`/`default`/`name`, stable setter, dev warnings); `useStableCallback.ts` | Erbium `#internal/use-controlled-state`, `#internal/change-details` (`reason`, `event`, `cancel()`, `isCanceled`), `#internal/use-stable-callback`. One `value`/`defaultValue`/`onValueChange`/`onValueCommitted` contract. No `view`, `mode`, `zoom`, `rotation` or `crop` duplicate props. |
| Context per root and error | `avatar/root/AvatarRootContext.ts:13-20`: `createContext<Ctx \| undefined>`, hook throws `'… must be placed within <…Root>.'` | One `CropperContext` in `parts.tsx`; `useCropperContext(part)` calls `missingContext(part, "<Cropper.Root>")` from `internal/dom.ts`; read with `React.use()`. Parts outside Root throw; no mode-mismatch errors because `Frame`/`Selection` select the model. |
| Hook shape | Erbium `useCarousel()` returns `{ state, actions }` (`packages/react/src/carousel/parts.tsx`); `useSlider()` returns context | `useCropper()` returns `{ state, actions }`; state includes read-only config needed for controls (`aspectRatio`, `minZoom`, `maxZoom`); no separate `constraints` object. |
| Docs / API reference | Base UI `docs/src/app/(docs)/react/components/slider/page.mdx`; erbium `packages/content/react/slider.md`, `packages/content/components/slider/index.md` | `packages/content/react/cropper.md` (anatomy both variants, value model, keyboard, styling hooks, helpers/API tables, link to styled page); `packages/content/components/cropper/index.md` + one `<variant>.md` per story; `packages/showcase/src/cropper/catalog.tsx`; update `sections.json`, `packages/content/react/index.md`, `packages/react/README.md`; JSDoc on exported types. |
| Tests | Base UI per-part `.test.tsx`, root `.spec.tsx` with `describeConformance`, jsdom + SSR `createRenderer` (`SliderRoot.test.tsx:1-120`, pointer capture stubs `:72-114`) | Erbium `vite-plus/test` + Testing Library: `core.test.ts` pure math both models, `cropper.test.tsx` pointer/pinch/wheel/keyboard/controlled/a11y, `cropper-server.test.tsx` SSR, `output.test.ts` fake canvas, manifest test. |
| Data attributes / styling | `building-components/references/data-attributes.mdx`: `data-state` for styling, `data-slot` stable identification, single `className` | `data-slot`s in UI layer (`cropper`, `cropper-viewport`, …); primitive data attributes only for real state; no state-specific className props; circle via class, not a prop. |

---

## 4. Build vs adopt comparison and decision

Measured sizes are min+gzip of published ESM (esbuild + gzip), React external; CSS separate when shipped as a file.

| Library | Crop model | Zoom | Mobile | A11y | Bundle (min+gzip) | React 19 | Headless / styling | Fit with Base UI conventions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Dice UI cropper** (source copy) | Fixed frame only | Wheel, pinch, keys (no zoom keys) | Touch + Safari gesture, document mouse/touch listeners, no Pointer Capture | Tab focus, arrows only; no roles | No package; 1,807-line file, cva + Base UI utils | Yes (Base UI hooks, no forwardRef) | Emits `cn-cropper*` classes, otherwise headless | Partial: `render` prop, but custom store, no `defaultValue`/details |
| **@origin-space/image-cropper** | Fixed crop area | Wheel/pinch/zoom prop, pan keys | Touch + wheel + ResizeObserver | `role=slider`, required Description | 3.8 kB | Likely (plain hooks) | Headless, consumer styles | No (own class prop, minimal state API) |
| **react-image-crop** | Resizable crop rect over children | None | Pointer Events single pointer, CSS touch-action | Excellent keyboard handles/labels | 4.5 kB + 1.1 kB CSS | Yes (dev React 19) | Prescriptive CSS | No (class, controlled-only, CSS import) |
| **react-easy-crop** | Fixed frame only | Wheel, pinch, controlled; zoom-to-point | Mouse/touch + Safari gestures, wheel passive:false, no Pointer Capture | Minimal (arrow keys, tabindex) | 6.3 kB + 1.7 kB dep, CSS 0.6 kB | Likely (class, peer ≥16.4, dev React 18) | Prescriptive CSS, auto-injects | No (class, controlled pixel props) |
| **react-advanced-cropper** | Resizable stencil (+ fixed size option) | Wheel, pinch, ref API, transitions | Touch class components, window resize only | None found | ~28 kB + deps (10.7 React + 15.5 core + 1.8 CSS) | Not verified (peer ≥16.8, dev types 17, beta) | Prescriptive global CSS/theme | No (settings + ref API, forwardRef) |
| **@zag-js/image-cropper** | Resizable crop selection + pan/zoom/flip | Wheel, pinch, `+/-` | Pointer + touch listeners, ResizeObserver, no Pointer Capture | Best (group/slider roles, i18n, keys) | 5 pkgs + adapter (~20–35 kB inferred) | Via `@zag-js/react` | Headless anatomy, inline essentials | No (state machine, `get*Props`, no video) |
| **Own (proposed)** | **Both via parts**: `Frame` (fixed) and `Selection` (resizable), shared value | Wheel, pinch, keys, slider via hook; workspace zoom internal | Pointer Events + capture, ResizeObserver, `touch-action:none`, pinch re-baseline, 44px hit slop | Group + application region, full key map, resize/rotate/flip keys, Description + live region | ~5–7 kB component + ~1 kB output helper, 0 deps, ~1 kB CSS | Yes (React 19 patterns, Base UI hooks) | Headless parts + data attrs + CSS vars | Yes (Base UI/erbium conventions) |

**Decision: own it.** Do not adopt or wrap a dependency.

Reasoning:

- No package offers both models with a single value; wrapping one means fighting its state and adding the missing model, a11y, output helper, Base UI parts and mobile pointer-capture layer ourselves.
- The resizable model is mostly pure geometry (rect resize with aspect/min/bounds, rotation/flip remap, view zoom), which is small, testable and reusable for both variants. The expensive parts of feature-rich libraries are their architecture (state machines, instance classes, theme CSS), not the math.
- Dice UI is the best reference for the frame model and Base UI usage, zag for selection/handle/keyboard semantics, react-advanced-cropper for the two-model state split and output-through-transforms, react-easy-crop for zoom-to-point and pinch math. All are MIT; we write fresh code and attribute formula sources in comments.

Risks / maintenance:

- We own interaction and a11y edge cases: pinch re-baselining, `pointercancel`, iOS Safari, screen-reader announcements, RTL/physical arrows, aspect-locked edge resizing. Mitigation: pure core with exhaustive tests, one interaction engine in `parts.tsx`, documented key map, real-device pass before release.
- Size estimate (~5–7 kB component + ~1 kB helper) is well below react-advanced-cropper/zag and has zero dependencies. Verify after build; target ≤7 kB gzip for the component entry excluding output helper.
- Licensing: borrow formulas only from MIT sources (`react-easy-crop`, Dice UI, zag, react-advanced-cropper); add a short attribution comment near adapted math. `react-image-crop` is ISC (also permissive) but not required for the selected formulas.
- No upstream fixes; no upstream breakage, peer churn or CSS injection.

---

## 5. Proposed API

### 5.1 Placement and layer split

Primitive (`@erbium-ui/react`, headless):

| File | Responsibility |
| --- | --- |
| `packages/react/src/cropper/core.ts` | Types + pure server-safe math for both variants: oriented size, rotation/flip remap, clamp, aspect-locked resize, frame crop zoom/pan, selection move/resize, workspace view zoom/pan (internal shape), default crop, output draw plan. No DOM, no React. |
| `packages/react/src/cropper/output.ts` | Browser output helpers: `getCroppedCanvas`, `getCroppedBlob` (rotation, flips, circle mask, max size, MIME/quality). No React; imports types/core from `core.ts`; SSR-importable, DOM only at call time. |
| `packages/react/src/cropper/parts.tsx` | `CropperRoot`, `CropperViewport`, `CropperImage`, `CropperVideo`, `CropperFrame`, `CropperSelection`, `CropperHandles`, `CropperHandle`, `CropperDescription`, `useCropper`, context, controlled state, measurement, pointer/wheel/pinch/keyboard interaction, live region. |
| `packages/react/src/cropper/client.ts` | `const Cropper = { Root, Viewport, Image, Video, Frame, Selection, Handles, Handle, Description }`, re-exports `useCropper`. |
| `packages/react/src/cropper/index.ts` | Public entry: client, part prop/state types, types + selected pure helpers from `core.ts`, `output.ts` helpers. Register `"cropper/index": "cropper/client"` in `entries.json#facades`; `"./cropper"` in `package.json#exports` and `publishConfig.exports`; manifest test enforces alignment. |

UI (`@erbium/ui`, styled):

| File | Responsibility |
| --- | --- |
| `packages/ui/src/components/cropper.tsx` | Flat exports `Cropper`, `CropperViewport`, `CropperImage`, `CropperVideo`, `CropperFrame`, `CropperSelection`, `CropperHandles`, `CropperHandle`, `CropperDescription`, plus optional `CropperControls`; `data-slot` names (`cropper`, `cropper-viewport`, …); Tailwind classes, skeleton hints, focus ring, mask, grid, handle visuals/hit slop, cursor per handle direction; re-export `useCropper`. |
| `packages/ui/src/styles/cropper.css` | Mask shadow/overlay, rounded/circle styling hook, rule-of-thirds grid, selection border/handles and 44px touch hit slop (`::before`), coarse-pointer sizing, reduced-motion overrides; imported in `globals.css`. |

**Split**: primitive owns state, math, gestures, keyboard, focusability, ARIA roles/announcements, essential inline positioning/transform, CSS variables and data attributes. UI owns visuals, hit-area enlargement, cursor affordances, focus ring, mask, grid, skeleton state, transitions and tokens. Nothing in the primitive knows Erbium colours or spacing. `CropperControls` (UI layer) composes existing `Slider` + `Button` with `useCropper()`: zoom slider, rotate CW/CCW, flip H/V, reset, with 44px touch targets and labels; consumers can render their own controls instead.

### 5.2 State model and geometry

```ts
type CropperRotation = 0 | 90 | 180 | 270;
type CropperShape = "rectangle" | "circle"; // output helper only
type CropperCropModel = "frame" | "selection"; // derived from the overlay part, never a prop

interface CropRect {
  /** Top-left and size in pixels of the oriented (flipped, rotated) media. */
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Controlled value: what is cropped and how the media is oriented. Resolution-independent. */
interface CropperValue {
  crop: CropRect;
  rotation: CropperRotation;
  flipX: boolean;
  flipY: boolean;
}

/** Output descriptor: value.crop + the transforms needed to draw it. */
interface CropperCrop extends CropRect {
  rotation: CropperRotation;
  flipX: boolean;
  flipY: boolean;
}

interface CropperMediaSize {
  naturalWidth: number;
  naturalHeight: number;
}

/** Internal only; not a prop. Workspace view for the selection overlay. */
interface CropperView {
  zoom: number; // magnification over fit-at-1
  centerX: number; // normalized centre of the viewport in oriented image space, 0–1
  centerY: number;
}
```

Orientation: the oriented image is the source mirrored horizontally if `flipX` and vertically if `flipY`, then rotated clockwise by `rotation`. This matches the CSS transform order `translate(...) rotate(rotation) scale(flipX ? -s : s, flipY ? -s : s)` (points scale/flip first, then rotate) and the canvas call order in §5.6. Oriented size swaps width/height for 90/270; flips do not change size. `crop` is always inside the oriented image.

Two models, one value (the model is chosen by `Frame` vs `Selection`):

- **Frame model** (`<Cropper.Frame>`): crop aspect is locked to `aspectRatio`; omitted means the frame fills the Viewport (its aspect). `zoom` means crop tightness: `zoom = baseCrop.width / crop.width` where `baseCrop` is the largest aspect rectangle fitting inside the oriented image (`baseW = min(ow, oh * A)`, `baseH = baseW / A`). At `zoom = 1` the crop is `baseCrop`; larger zoom shrinks `crop` around an anchor. Panning changes `crop.x/y`; clamping keeps it inside the image. The displayed frame is the largest aspect rectangle inside Viewport (`F`); media screen scale `s = F.w / crop.width`; media offset so the crop centre maps to the frame centre: `dx = (ow / 2 - (crop.x + crop.width / 2)) * s`, `dy` likewise; transform order `translate(dx,dy) rotate(R) scale(flipX ? -s : s, flipY ? -s : s)` with the element centred and rotated/flipped around its centre.
  - Pan by pointer delta `(dxPx, dyPx)`: `crop.x -= dxPx / s`, `crop.y -= dyPx / s`; clamp.
  - Zoom at frame point `(ux, uy)` (offset from frame centre divided by frame size, −0.5…0.5): source point `sx = crop.x + (0.5 + ux) * crop.width`; next width `w' = crop.width * zoom / nextZoom`; `x' = sx - (0.5 + ux) * w'`; height derived from aspect; clamp position and to image.
- **Selection model** (`<Cropper.Selection>`): `crop` is any rectangle inside the image, optionally locked to `aspectRatio` (omitted = free), with minimum side `minSize` (default 16 oriented px). The workspace fits the whole oriented image at `view.zoom = 1` (`fitScale = min(V.w / ow, V.h / oh)`; display scale `s = fitScale * view.zoom`). Visible normalized size `vw = V.w / (s * ow)`, `vh = V.h / (s * oh)`; clamp `centerX ∈ [vw/2, 1 - vw/2]`, `centerY` likewise. Displayed image offset `dx = (0.5 - centerX) * ow * s`. Crop box in viewport pixels: `left = V.w/2 + (crop.x - centerX * ow) * s`, similarly top/width/height. `zoom` here is the internal workspace `view.zoom`.
  - Move crop by pointer delta: `crop.x += dxPx / s`, clamp inside image.
  - Resize by handle: convert delta to oriented px with `/ s`. Corner handles anchor the opposite corner and move both edges; edge handles anchor the opposite edge on their axis and grow/shrink the perpendicular dimension around its centre when aspect-locked. With aspect locked, derive the dependent dimension from the primary one; clamp to `minSize`, image bounds and aspect (never flip past the opposite edge). Free aspect resizes each axis independently. `containCrop`-style containment rules (`react-image-crop/src/utils.ts:123-243`) are the reference.
  - Workspace zoom at viewport point: `sx = centerX + (px / V.w) * vw`; with `vw' = vw * zoom / nextZoom`, `centerX' = sx - (px / V.w) * vw'`; same for y; clamp. View pan: move `centerX/Y` opposite the pointer delta in normalized units, clamp. This view is presentation state (not part of `value`), like a scroll position: it does not change the crop or fire `onValueChange`.
- **Rotation / flip remap**: `rotate(+90)` maps the crop centre `(cx, cy)` (normalized in oriented space) to `(1 - cy, cx)`; `flipX` maps `cx` to `1 - cx`; `flipY` maps `cy` to `1 - cy`. Crop pixel width/height stay the same through the remap, then the core clamps size (preserving aspect in frame / locked selection) and position into the new oriented image. Content rotates/mirrors under the box; the box's output pixel size is preserved unless clamping requires shrinking.
- **Default value**: frame = centred `baseCrop`; selection free = centred 80% of the oriented image; selection locked = centred largest aspect-fit rectangle within 80% of the image. Recomputed only when no value/defaultValue was supplied and media dimensions first become known (or `aspectRatio` changes the lock).
- **Resize stability**: `crop` is natural pixels, so Viewport resize changes nothing in `value`; workspace `view` is normalized, so it also survives resize. Only display sizes and transforms recompute; no callbacks fire on resize.
- **Clamping controlled values**: render uses a clamped projection of out-of-range controlled values; the prop is never mutated; the next user change starts from the clamped projection. Changing `aspectRatio`/`minSize` re-clamps without emitting.

`core.ts` exports pure functions for tests and server/advanced use (`getOrientedSize`, `getBaseCrop`, `clampCrop`, `resizeCrop`, `moveCrop`, `rotateCrop`, `flipCrop`, `zoomFrameCrop`, `zoomView`, `panView`, `getDefaultValue`, `getOutputPlan`, layout helpers).

### 5.3 Parts and anatomy

Fixed-frame (`<Cropper.Frame>`):

```text
Cropper.Root                 role="group"; state provider, CSS vars, data-* state, hidden live region
├── Cropper.Viewport         sized/clipped focusable interaction surface (role="application"); ResizeObserver target
│   ├── Cropper.Image | Cropper.Video    transformed media; one media part
│   ├── Cropper.Frame        fixed crop window overlay; aria-hidden; pointer-events none; accepts children (grid/guides)
│   └── Cropper.Description  optional visually-hidden instructions (or place anywhere in Root); default text if no children
└── (optional) controls      your buttons/sliders using useCropper(), or UI CropperControls
```

Resizable-selection (`<Cropper.Selection>`):

```text
Cropper.Root
└── Cropper.Viewport
    ├── Cropper.Image | Cropper.Video    workspace-fitted media (view zoom/pan)
    ├── Cropper.Selection               resizable/movable crop box overlay; aria-hidden; accepts children (grid/guides)
    │   └── Cropper.Handles             renders 8 Cropper.Handle children (or place individual Handles yourself)
    └── Cropper.Description
```

| Part | Default element | Responsibility | Key props |
| --- | --- | --- | --- |
| `Cropper.Root` | `div` | Holds `value` (controlled/uncontrolled), reports changes/commits, renders hidden status region, provides `{ state, actions }`; `Frame`/`Selection` tell it which model is active | the Root props in §5.4 + `render`/`ref`/`className`/`style` |
| `Cropper.Viewport` | `div` | Measured, clipped, focusable interaction surface; owns pointer/wheel/keyboard listeners; sets `touch-action:none`, `user-select:none` inline; `aria-label` required in practice | `aria-label`, `render`, children, state `className`/`style`, element event props (e.g. `onWheel` to opt out) |
| `Cropper.Image` | `img` | Displays `<img>`; reports natural size on load and when already complete; passes `crossOrigin`, `src`, `alt`; default `draggable={false}` | img props, `render` |
| `Cropper.Video` | `video` | `<video>` defaults `autoPlay`, `muted`, `loop`, `playsInline`, `controls={false}`; measures `videoWidth/videoHeight` on `loadedmetadata`; accepts `src` or `<source>` children | video props, `render` |
| `Cropper.Frame` | `div` | Selects the frame model. Centred box at the aspect-fit frame size (`width/height` inline; `aria-hidden`; `pointer-events:none`) carrying interaction state; children for guides/grid | `render`, children |
| `Cropper.Selection` | `div` | Selects the selection model. Crop box positioned from `crop` through the workspace view, carries interaction state, accepts handles/guides as children | `render`, children |
| `Cropper.Handles` | none | Renders the eight `Handle`s in fixed order (`nw, n, ne, e, se, s, sw, w`) with `data-position` | `render` |
| `Cropper.Handle` | `div` | Individual resize handle at `position`; pointer target only, `aria-hidden="true"`, `touch-action:none`; essential absolute placement inline; consumer/UI adds visuals and hit slop | `position` (`nw\|n\|ne\|e\|se\|s\|sw\|w`), `render` |
| `Cropper.Description` | `span` (visually hidden inline styles) | Screen-reader instructions; default text per model if no children; Viewport links to it via `aria-describedby` | children, `render` |

There is no `mode`/`shape`/`aspect`-variant boolean. `Frame` and `Selection` register their model with Root (on mount, before paint via layout effect); rendering both is an error. On the server and first client render Root defaults to `frame`, so hydration matches; the selection model activates before paint and media dimensions arrive later via load anyway. Controls are composed from `useCropper()`; the primitive ships no slider/button.

### 5.4 Props, state, actions

Root types (parts extend `useRender.ComponentProps<"div", State>` so every part supports `render`, `ref`, element props, and `className`/`style` as strings/objects/functions of state):

```ts
type CropperChangeReason =
  | "pointer"
  | "pinch"
  | "wheel"
  | "keyboard"
  | "action";

type CropperChangeDetails = ChangeDetails<CropperChangeReason>; // { reason, event, cancel(), isCanceled }

interface CropperRootProps extends Omit<
  useRender.ComponentProps<"div", CropperRootState>,
  "defaultValue"
> {
  /** Controlled crop + orientation. */
  value?: CropperValue;
  /** Initial value; defaults described in §5.2. */
  defaultValue?: CropperValue;
  /** Live value changes with reason/event; call details.cancel() to reject the change. */
  onValueChange?: (value: CropperValue, details: CropperChangeDetails) => void;
  /** End of an interaction (pointer up/cancel, wheel idle, keyup) and each completed action. */
  onValueCommitted?: (
    value: CropperValue,
    details: CropperChangeDetails
  ) => void;

  /**
   * Crop aspect lock. Frame model: omitted = the viewport's shape (frame fills Viewport).
   * Selection model: omitted = free, number = locked.
   */
  aspectRatio?: number;
  /** Minimum crop side in oriented media pixels (selection model). @default 16 */
  minSize?: number;

  /** Zoom limits. Frame: crop zoom over aspect-fit. Selection: workspace zoom. @default 1 / 4 */
  minZoom?: number;
  maxZoom?: number;

  /** @default false */
  disabled?: boolean;
  /** Value cannot change from user input or actions; remains focusable/readable. @default false */
  readOnly?: boolean;

  /** Formats the polite live-region announcement. Default English message per change. */
  getAnnouncement?: (details: {
    value: CropperValue;
    crop: CropperCrop;
    reason: CropperChangeReason;
  }) => string;
}
```

That is the whole Root surface: 4 state props, 4 geometry/limit props, 2 platform states, 1 localisation hook. Everything previously proposed as a knob is composition or a constant:

| Removed knob | Replaced by |
| --- | --- |
| `mode` | render `<Cropper.Frame>` or `<Cropper.Selection>` (explicit variants) |
| `shape` | styling (`rounded-full` on Frame/Selection) + `shape` option of `getCroppedBlob` |
| `view` / `defaultView` / `onViewChange` / `onViewCommitted` | internal presentation state; read `state.zoom`, call `actions.setZoom`; reset with `actions.reset` |
| `minSize`/`maxSize` objects | one `minSize` number; max is the image bounds (apply output limits with `maxSize` in the helper) |
| `zoomStep`, `zoomSpeed`, `keyboardStep`, `wheelZoom` | fixed constants; custom controls call `actions.setZoom`/`setValue`; `onWheel` on Viewport calls `preventDefault()` to opt out of wheel zoom |
| `instructions` | `<Cropper.Description>` children |
| `onCropChange`/`onZoomChange`/`onRotationChange`/`onCropComplete` | `onValueChange` / `onValueCommitted` (+ `details.reason`) |

- **Controlled/uncontrolled**: one `value`/`defaultValue` contract. To control one slice, hold the object and spread the rest. `onValueChange` is the live change; `onValueCommitted` is completion. No per-slice duplicate props.
- **Change details**: erbium's `createChangeDetails` (`packages/react/src/internal/change-details.ts`) — `{ reason, event, cancel(), isCanceled }`. A canceled step keeps the previous state; canceled drags continue from the last accepted state. `onValueCommitted` fires at pointer up/cancel, wheel idle (~200 ms), keyup, and after each action call (actions report both live and committed with reason `"action"`).
- **Zoom vocabulary**: `state.zoom` is the active model's zoom (frame: `baseCrop.width / crop.width`; selection: workspace `view.zoom`). `actions.setZoom` changes whichever is active, anchored at an optional viewport point.

`useCropper()` returns `{ state, actions }` (same shape as `useCarousel()`):

```ts
interface CropperState {
  value: CropperValue;
  crop: CropperCrop; // value.crop + rotation/flipX/flipY, for getCroppedBlob
  zoom: number; // active zoom as above
  mediaSize: CropperMediaSize | null;
  /** Displayed size of the active crop box in CSS px (frame: window; selection: box). */
  boxSize: { width: number; height: number } | null;
  interaction: "none" | "pan" | "pinch" | "move" | "resize";
  ready: boolean; // media loaded + viewport measured + default crop applied
  disabled: boolean;
  readOnly: boolean;
  /** Read-only config for controls (zoom slider bounds, aspect state). */
  aspectRatio: number | undefined;
  minZoom: number;
  maxZoom: number;
}

interface CropperActions {
  setValue: (value: CropperValue) => void; // clamped to bounds/aspect/minSize
  setZoom: (
    zoom: number,
    options?: { anchor?: { x: number; y: number } }
  ) => void; // active model; anchor is viewport CSS px
  rotate: (delta?: 90 | -90) => void; // default +90
  flip: (axis: "x" | "y") => void;
  reset: () => void; // returns to defaultValue (or computed defaults) and fits the workspace view
}
```

`anchor` is in Viewport CSS pixels relative to Viewport's top-left; omitted = frame/viewport centre. Fixed constants (module-level, not props): keyboard pan/move step 10 CSS px, Shift fine step 20%, zoom step for keyboard `+`/`-` 10% multiplicative, wheel factor `exp(-deltaY * 0.002)`, minimum crop side default 16 oriented px.

### 5.5 Styling hooks

Data attributes (present and empty when true via `dataFlag`; enums carry values):

| Attribute | Where | Meaning |
| --- | --- | --- |
| `data-mode` | Root, Viewport | `"frame"` or `"selection"` (derived from the rendered overlay part) |
| `data-interaction` | Root, Viewport, Frame, Selection | `"none" \| "pan" \| "pinch" \| "move" \| "resize"` |
| `data-dragging` | Root, Viewport, Frame, Selection | A pointer interaction is active |
| `data-pinching` | Root, Viewport | Two or more pointers are active |
| `data-ready` | Root, Viewport, Image, Video | Media size known, viewport measured, default/initial crop applied |
| `data-disabled` / `data-readonly` | Root, Viewport | Platform states |
| `data-rotation` | Root | `"0" \| "90" \| "180" \| "270"` |
| `data-flip-x` / `data-flip-y` | Root | Present when flipped |
| `data-position` | Handle | `nw\|n\|ne\|e\|se\|s\|sw\|w` (also used by UI cursors) |

CSS custom properties on `Root` (inherited by parts and controls):

| Property | Value | Use |
| --- | --- | --- |
| `--cropper-zoom` | unitless number | Active zoom readout; frame crop zoom or selection workspace zoom |
| `--cropper-rotation` | angle (e.g. `90deg`) | Custom guides/overlays |
| `--cropper-crop-x` / `--cropper-crop-y` | percentage of oriented media | Custom previews/maps |
| `--cropper-crop-width` / `--cropper-crop-height` | percentage of oriented media | Crop readouts, indicator width |
| `--cropper-box-width` / `--cropper-box-height` | CSS px | Size of the active crop box on screen |

Parts' essential inline styles: Viewport (`position:relative; overflow:hidden; touch-action:none; user-select:none`), media (absolute, centred, transform, `max-width/max-height:none`, `will-change:transform`), Frame (absolute centred, width/height, `pointer-events:none`), Selection (absolute left/top/width/height from view mapping, `touch-action:none`), Handles (absolute placement per position, `touch-action:none`), Description (visually hidden inline styles). Consumers add visuals through `className`/`style`/`render`; internal transform/size styles win by `mergeProps` order and are documented. Circle is a UI class (`rounded-full` / `border-radius: 50%`), not a prop.

### 5.6 Output helpers

`output.ts`, no React, browser-only at call time:

```ts
interface CropperCropOptions {
  /** MIME type. @default "image/png" (keeps alpha for circle masks) */
  type?: string;
  /** 0–1 for lossy types. */
  quality?: number;
  /** Clip to circle/ellipse. @default "rectangle" */
  shape?: CropperShape;
  /** Downscale proportionally if larger; never upscales. */
  maxSize?: { width?: number; height?: number };
}

/** Draws the crop at natural resolution (scaled by maxSize) and returns the canvas. */
function getCroppedCanvas(
  source: CanvasImageSource, // HTMLImageElement | HTMLVideoElement | ImageBitmap | HTMLCanvasElement
  crop: CropperCrop, // useCropper().state.crop, or { ...value.crop, rotation, flipX, flipY }
  options?: CropperCropOptions
): HTMLCanvasElement;

function getCroppedBlob(
  source: CanvasImageSource,
  crop: CropperCrop,
  options?: CropperCropOptions
): Promise<Blob>; // rejects with a clear message on tainted canvas / null toBlob
```

Behaviour: `document.createElement("canvas")` + `toBlob` (no DPR multiplication; output is natural pixels). Output canvas = `round(crop.width * scale) × round(crop.height * scale)` with `scale = min(1, maxSize limits)`. Draw order: translate to the crop origin; move to the oriented image centre; call `rotate(rotation * π / 180)` then `scale(flipX ? -1 : 1, flipY ? -1 : 1)` (canvas transforms apply to points in reverse call order, so source points are flipped first, then rotated — matching §5.2 and CSS); draw the unrotated source centred. For `shape="circle"`, clip an ellipse to the crop box (transparent corners; choose a PNG/WebP type to keep alpha). Video draws the current frame. Cross-origin images must load with `crossOrigin="anonymous"` on `Cropper.Image`; `getCroppedBlob` rejects with a descriptive error when the canvas is tainted. `core.ts#getOutputPlan(crop, maxSize)` returns the pure size/transform plan so draw math is unit-testable server-side. Kept in its own module so it tree-shakes out when unused.

### 5.7 Usage examples

Fixed-frame with controls (primitive):

```tsx
import { Cropper, useCropper } from "@erbium-ui/react/cropper";
import { Button } from "@erbium/ui/components/button";
import { Slider } from "@erbium/ui/components/slider";

function ZoomSlider() {
  const { state, actions } = useCropper();
  return (
    <Slider
      aria-label="Zoom"
      min={state.minZoom}
      max={state.maxZoom}
      step={0.01}
      value={[state.zoom]}
      onValueChange={(value) =>
        actions.setZoom(Array.isArray(value) ? value[0] : value)
      }
    />
  );
}

function Toolbar() {
  const { actions } = useCropper();
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Rotate 90° counter-clockwise"
        onClick={() => actions.rotate(-90)}
      >
        ↺
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Rotate 90° clockwise"
        onClick={() => actions.rotate(90)}
      >
        ↻
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Flip horizontally"
        onClick={() => actions.flip("x")}
      >
        ⇋
      </Button>
      <ZoomSlider />
    </div>
  );
}

export function AvatarEditor({ src }: { src: string }) {
  return (
    <Cropper.Root aspectRatio={1}>
      <Cropper.Viewport
        aria-label="Crop profile photo"
        className="aspect-square w-full"
      >
        <Cropper.Image src={src} alt="" crossOrigin="anonymous" />
        <Cropper.Frame className="rounded-full border-2 border-white" />
        <Cropper.Description />
      </Cropper.Viewport>
      <Toolbar />
    </Cropper.Root>
  );
}
```

Resizable selection with handles (free-form):

```tsx
<Cropper.Root minSize={64}>
  <Cropper.Viewport aria-label="Crop image" className="h-96 w-full">
    <Cropper.Image src={src} alt="" />
    <Cropper.Selection className="border-2 border-white">
      <Cropper.Handles />
    </Cropper.Selection>
    <Cropper.Description />
  </Cropper.Viewport>
</Cropper.Root>

// Individual handles instead of all eight:
// <Cropper.Selection> <Cropper.Handle position="se" /> </Cropper.Selection>

// Locked ratio: <Cropper.Root aspectRatio={4 / 3}>…Selection…</Cropper.Root>
```

Controlled value + save:

```tsx
const [value, setValue] = useState<CropperValue>(() => ({
  crop: { x: 0, y: 0, width: 1, height: 1 }, // clamped once media loads, or pass a full value
  rotation: 0,
  flipX: false,
  flipY: false,
}));

function SaveButton({
  imageRef,
}: {
  imageRef: React.RefObject<HTMLImageElement | null>;
}) {
  const { state } = useCropper();
  return (
    <Button
      disabled={!state.ready}
      onClick={async () => {
        if (!imageRef.current) return;
        // state.crop already includes rotation + flips, clamped to the loaded media.
        const blob = await getCroppedBlob(imageRef.current, state.crop, {
          type: "image/webp",
          quality: 0.9,
        });
        // upload or URL.createObjectURL(blob)
      }}
    >
      Save
    </Button>
  );
}

<Cropper.Root value={value} onValueChange={setValue} aspectRatio={16 / 9}>
  <Cropper.Viewport aria-label="Crop cover" className="aspect-video w-full">
    <Cropper.Image ref={imageRef} src={src} alt="" />
    <Cropper.Frame />
    <Cropper.Description />
  </Cropper.Viewport>
  <SaveButton imageRef={imageRef} />
</Cropper.Root>;
// For a server-side spec: value + media natural size is everything needed.
```

Video:

```tsx
<Cropper.Root aspectRatio={1}>
  <Cropper.Viewport aria-label="Crop a video frame" className="size-72">
    <Cropper.Video src="/clip.mp4" />
    <Cropper.Frame className="rounded-full" />
    <Cropper.Description />
  </Cropper.Viewport>
</Cropper.Root>
// crop the current frame: await getCroppedBlob(videoEl, state.crop, { type: "image/jpeg", quality: 0.9 })
```

Opting out of wheel zoom (composition, no `wheelZoom` prop):

```tsx
<Cropper.Viewport
  aria-label="Crop image"
  onWheel={(event) => {
    if (!zoomOnScroll) event.preventDefault();
  }}
>
  ...
</Cropper.Viewport>
```

### 5.8 Non-goals and extension points

Out of scope for v1: free-angle rotation (quarter turns only), perspective/keystone, filters/adjustments, annotations/draw, video trimming/encoding/audio, animated GIF frame selection, face detection/auto-framing, server-side rendering of pixels (specs are exportable), built-in upload/network, EXIF rewriting, multi-crop. `objectFit` modes, `allowOverflow`, `snapPixels`, `withGrid` prop and a separate grid part are omitted (grid is a styled child of `Frame`/`Selection`).

Extension points: `useCropper()` state/actions for any toolbar or aspect picker; `render` on every part; pure `core.ts` functions for server crop specs or custom UIs; `Frame`/`Selection` children for guides; `output.ts` options for MIME/quality/mask/size; UI-layer composition for upload/dialog flows. A future magnet/snap or aspect presets feature is a consumer of `actions.setValue`/`state`, not a new core mode or Root prop.

### 5.9 Testing plan

- **Core unit tests** (`core.test.ts`, server-safe, no DOM):
  - geometry: oriented size for all rotations; default crop for frame/locked/free; clamp bounds; frame base crop and zoom relationship; selection aspect-fit and `minSize`;
  - frame math: pan direction/clamp; zoom-at-point invariant (source point under anchor unchanged); zoom clamp; rotation/flip remap preserves pixel size and centre, then clamps;
  - selection math: move clamp; corner/edge resize with and without aspect lock at all 8 handles (opposite anchor fixed, no flip past min, `minSize`, bounds); workspace view fit/clamp/zoom-at-point/pan; rotation of a free rect at each quadrant; property tests with random sizes/aspects;
  - output: `getOutputPlan` size/scale never upscales; rounding ≥1px; circle plan.
- **Output tests** (`output.test.ts`): fake 2D context asserting canvas size, transform order for every rotation×flip combination, crop origin translate, circle clip, `type`/`quality` forwarded to `toBlob`, tainted-canvas rejection message; compare rotation/flip mapping against a small reference matrix.
- **Interaction tests** (`cropper.test.tsx`, jsdom with stubbed `getBoundingClientRect`, `ResizeObserver`, `setPointerCapture`, `naturalWidth/Height`):
  - frame: drag pans with reason `pointer`; pointerup commits; pointercancel/lostpointercapture cleans up; wheel native listener zooms at pointer and debounces commit; `onWheel` calling `preventDefault()` skips zoom; pinch with two touch pointers zooms/pans around midpoint and re-baselines; keyboard arrows/Shift, +/- , R/Shift+R, H/V;
  - selection: drag inside Selection moves crop; drag outside pans workspace view; each handle resizes in the right direction (aspect free + locked) and respects `minSize`; two-finger pinch zooms view while crop stays; keyboard Alt+arrows resize while arrows move; handles not focusable; `data-interaction` transitions; `data-mode` switches when Selection mounts;
  - shared: disabled/readOnly ignore all input and actions; controlled value does not mutate internally; `details.cancel()` rejects a step; render prop/ref forwarding/state-function className; data attributes + CSS vars; context error outside Root; `useCropper` returns `{ state, actions }` and actions (`setValue`, `setZoom`, `rotate`, `flip`, `reset`) behave; live-region text after keyup; `Description` links `aria-describedby`.
- **Mobile touch approach**: jsdom covers pointer-ID logic; real gesture confidence needs a real engine. Pre-release checklist (manual or Playwright WebKit/iPhone emulation + Chromium CDP `Input.dispatchTouchEvent` for multi-touch): single-finger drag in both variants, pinch zoom + two-finger pan, no page scroll/zoom while touching Viewport, `touch-action:none` on handles, handle hit slop works with a finger, no long-press menu/text selection, rotation/flip buttons reachable, 300% page zoom unaffected. Keep out of `vp test` until an e2e harness exists.
- **SSR/server tests** (`cropper-server.test.tsx`): `renderToString` without `window`; no module-scope DOM; markup includes group/viewport/instructions; selection overlay hydrates without mismatch then activates.
- **Repo checks**: manifest/entries test, `vp run react:test`, `vp check`, stylelint for `cropper.css`, `vp run registry`/`registry:check`, docs link check via `vp run ready`.

---

## 6. Interaction, responsiveness and accessibility spec

### 6.1 Pointer and touch model

- **One unified pointer path** (mouse, touch, pen) on `Viewport` using Pointer Events and `setPointerCapture(pointerId)` on Viewport. Active pointers live in a `Map<pointerId, { x, y }>`; `pointerdown` chooses the gesture from the event target and the active overlay model; `pointermove` updates; `pointerup`, `pointercancel`, `lostpointercapture` end and commit. No document-level move/up listeners.
- **Gesture start**:
  - Frame model, primary pointer anywhere in Viewport: **pan crop** (`interaction="pan"`); drag image with 1:1 pointer movement (`crop.x -= dx / s`). Focus Viewport with `preventScroll` if not focused. Mouse: primary button only (button 0); ignore if `disabled`/`readOnly`.
  - Selection model, primary pointer on a `Handle`: **resize** (`"resize"`); record handle position, start crop, start view scale, opposite anchor.
  - Selection model, primary pointer on the `Selection` box (not a handle): **move crop** (`"move"`); record start pointer and crop.
  - Selection model, primary pointer elsewhere on Viewport: **pan workspace view** (`"pan"`).
  - Second pointer landing anywhere while a gesture is active: switch to **pinch** (`"pinch"`); discard the in-flight move/resize/pan baseline and re-baseline from both pointers' midpoint and distance so the crop/view never jumps. Pinch scales the active target around the midpoint and pans by midpoint delta: frame model zooms/pans the crop (same math as wheel zoom of crop + crop pan); selection model zooms/pans the workspace view and the crop stays unchanged. No pinch rotation (deliberate: rotation is an explicit 90° action, avoiding accidental tilt).
  - Pointer count changes (third finger ignored; one of two lifts): end pinch, re-baseline if one pointer remains, or finish if none remains and commit. `pointercancel`/`lostpointercapture` ends the gesture, releases capture and commits the last accepted state (no rollback surprise; the user already saw the live result).
- **Geometry stability during a gesture**: snapshot starting crop/view + pointer start; compute from snapshot + total delta each move (no incremental drift, clean cancellation). Do not accumulate deltas across clamp boundaries. Cache the Viewport bounding rect at gesture start and refresh on scroll/resize (`ResizeObserver` / window scroll capture) rather than calling `getBoundingClientRect()` per move; wheel events may read it once per event.
- **Reflow-free feedback**: every move is a pure state transition + CSS transforms/positions; no layout reads per move except the cached rect; no per-event animations. React state updates per pointer event (coalesce to one update per animation frame only if profiling shows a need; callbacks/API stay the same).
- **Touch correctness**: `touch-action: none` inline on Viewport, Selection and Handles; `user-select: none`; UI layer adds `-webkit-touch-callout: none`, `overscroll-behavior: contain`, and no `:hover`-dependent affordances. Handle hit areas are at least 44×44 CSS px on coarse pointers via invisible hit slop in `cropper.css` (visible handle smaller), while the selection border/inside remains easy to grab. `gesturestart` on Viewport calls `preventDefault()` as an iOS Safari guard (page zoom), with no gesture rotation handling. Long-press context menu on media/selection suppressed in UI CSS. No double-tap zoom because `touch-action:none`.
- **`disabled`**: no pointer/wheel/keyboard handling, not focusable (`tabIndex=-1`), `aria-disabled="true"`, `data-disabled`. **`readOnly`**: no user input and actions are no-ops, but stays focusable, `data-readonly`, Description mentions read-only; controlled parent updates still render.

### 6.2 Wheel, zoom and smoothness rules

- Native `wheel` listener on Viewport attached in an effect with `{ passive: false }` (React's delegated wheel is passive); removed on unmount. A consumer `onWheel` prop on Viewport runs first through `mergeProps`; if it calls `preventDefault()`, the internal zoom skips (wheel opt-out by composition, no prop). Otherwise prevent default over the Viewport so the page/dialog does not scroll. Normalise `deltaMode` (line ×16, page ×400); zoom factor `exp(-deltaY * 0.002)` (scroll up = zoom in), clamped to `[minZoom, maxZoom]`, anchored at the pointer via the zoom-at-point formula. Wheel idle timer ~200 ms ends interaction and commits (reason `wheel`).
- **Zoom targets**: frame model zooms the crop (image appears larger under the fixed window); selection model zooms the workspace view (crop rect stays on the same image pixels). Both clamp continuously; no overscroll/bounce.
- **Smoothness/expectability principles**: direct 1:1 drag with pointer capture (no start threshold); multiplicative zoom so pinch/wheel feel the same at every zoom; clamp continuously and never let release change the visual state; no inertia/fling and no snap animations (state changes are immediate and deterministic); aspect-locked resize anchors the opposite corner/edge and never flips over; rotation/flip keep the crop's pixel size and centre as closely as bounds allow; pointer/focus do not jump; all interactions reversible via `reset`/actions.
- **Reduced motion**: no motion in the primitive; UI layer has no transform transitions by default; any optional transition sits inside `@media (prefers-reduced-motion: no-preference)`.

### 6.3 Responsiveness and SSR

- `ResizeObserver` on Viewport updates `viewportSize` and derived display geometry; value and workspace view are unchanged; no callbacks emitted. Orientation changes and device rotation arrive through ResizeObserver.
- Media loads: `Image` reads `naturalWidth/naturalHeight` on `load` and when already `complete` at hydration; `Video` reads `videoWidth/videoHeight` on `loadedmetadata`; `mediaSize` triggers default crop (if no controlled/default value) and `ready`.
- **SSR/hydration**: `core.ts` pure; no `window`/`document`/DPR at module scope; no measurement during render. Server renders Root group, Viewport shell, instructions, and frame-mode defaults; `Selection` activates the selection model in a layout effect before paint (media loads later), so server and first client render match and there is no flash of wrong layout/state. Media is hidden via absence of `data-ready` in the UI layer until measured/loaded, so first paint has no hydration mismatch or layout jump inside the consumer-sized Viewport. Listeners attach in effects.
- **Container sizing**: the consumer sizes Viewport with CSS (height/aspect); the primitive sizes Frame/Selection and media from it. Changing `aspectRatio`/`minSize` re-clamps render without emitting.

### 6.4 Accessibility spec

- **Root**: `role="group"`, labelled by `aria-label`/`aria-labelledby` when provided (e.g. "Edit profile photo"). Contains a visually hidden `role="status" aria-live="polite"` region.
- **Viewport**: the single focusable control (`tabIndex={0}`, `-1` when disabled) for the whole cropper, both models. `role="application"`, `aria-roledescription="image cropper"`, `aria-label` supplied by the consumer (no hardcoded English name; describes the task). `aria-describedby` links `<Cropper.Description>` (default English text per model: frame — "Use the arrow keys to move the image, plus and minus to zoom, and R to rotate."; selection — "Use the arrow keys to move the crop, Alt with arrow keys to resize it, plus and minus to zoom, and R to rotate."). `aria-disabled="true"` when disabled. Read-only via `data-readonly` + Description; `aria-readonly` is invalid on `application` so it is not used.
- **Image/Video**: `alt` passes through on Image (recommend `alt=""` because the viewport label describes the task; meaningful alt allowed); Video `aria-hidden="true"`; `draggable={false}`. **Frame/Selection/Handles/Handle**: `aria-hidden="true"`, purely visual/pointer affordances; all keyboard control lives on the focused Viewport (one tab stop, not eight). **External controls**: native `Button`/Slider parts with labels; no extra roving focus. **Description**: visually hidden by default; consumers may style it visible or place it anywhere inside Root.
- **Live announcements**: after keyboard keyup (debounced ~300 ms), wheel idle, pointer commit, and actions — never on every pointer move. Default English formatter describes zoom/rotation/orientation and crop size (e.g. "Zoom 1.5 times. Crop 640 by 640 pixels." / "Rotated 90 degrees. Flipped horizontally."). Computed from clamped value/crop; overridable via `getAnnouncement`.
- **Keyboard map** (handled only when Viewport has focus; unhandled keys and modifier chords pass through; all handled keys `preventDefault`; repeat steps; keyup commits with reason `keyboard` and updates live region):

| Key | Frame model | Selection model |
| --- | --- | --- |
| Arrows | Pan image/crop by 10 CSS px (image follows arrow; spatial, not RTL-mirrored) | Move crop box by 10 CSS px (spatial) |
| Shift + Arrows | Same, 2 CSS px (fine, 20% of step) | Same (fine) |
| Alt + Arrows | — | Resize from right/bottom edge (Left/Right change width, Up/Down change height), anchored top-left; with aspect lock derive the other dimension; respects `minSize`/bounds |
| `+` / `=` | Zoom crop in by 10% around frame centre | Zoom workspace view in by 10% around viewport centre |
| `-` / `_` | Zoom crop out | Zoom workspace view out |
| `R` | Rotate 90° clockwise | Rotate 90° clockwise |
| Shift + `R` | Rotate 90° counter-clockwise | Rotate 90° counter-clockwise |
| `H` / `V` | Flip horizontally / vertically | Flip horizontally / vertically |

- **RTL**: all pointer math, handle positions and arrow keys are physical/spatial; no mirroring (rotation/flip are content operations). UI cursors follow physical handle directions.
- **Focus**: pointerdown focuses Viewport (unless disabled); focus ring styled by UI on Viewport `:focus-visible`; opening in a Dialog follows normal Dialog focus handling.

---

## 7. Integration examples

### 7.1 Avatar with upload and preview (fixed-frame subset, Dialog)

```tsx
import { Cropper, useCropper, getCroppedBlob } from "@erbium-ui/react/cropper";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@erbium/ui/components/avatar";
import { Button } from "@erbium/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@erbium/ui/components/dialog";
import { useRef, useState } from "react";

function CropStep({
  fileUrl,
  onCancel,
  onSave,
}: {
  fileUrl: string;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
}) {
  const imageRef = useRef<HTMLImageElement>(null);

  return (
    <Cropper.Root aspectRatio={1}>
      <Dialog.Panel>
        <DialogHeader>
          <DialogTitle>Edit profile photo</DialogTitle>
        </DialogHeader>
        <DialogContent>
          <Cropper.Viewport
            aria-label="Crop profile photo"
            className="aspect-square w-full"
          >
            <Cropper.Image
              ref={imageRef}
              src={fileUrl}
              alt=""
              crossOrigin="anonymous"
            />
            <Cropper.Frame className="rounded-full border-2 border-background shadow-[0_0_0_9999px_rgb(0_0_0/0.5)]" />
            <Cropper.Description />
          </Cropper.Viewport>
        </DialogContent>
        <CropActions imageRef={imageRef} onCancel={onCancel} onSave={onSave} />
      </Dialog.Panel>
    </Cropper.Root>
  );
}

function CropActions({
  imageRef,
  onCancel,
  onSave,
}: {
  imageRef: React.RefObject<HTMLImageElement | null>;
  onCancel: () => void;
  onSave: (blob: Blob) => void;
}) {
  const { state, actions } = useCropper();
  return (
    <Dialog.Footer>
      <Button variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label="Rotate 90° clockwise"
        onClick={() => actions.rotate(90)}
      >
        ↻
      </Button>
      <Button
        disabled={!state.ready}
        onClick={async () => {
          if (!imageRef.current) return;
          // Square output; Avatar clips to circle/squircle. Pass { shape: "circle" } for transparent corners.
          onSave(
            await getCroppedBlob(imageRef.current, state.crop, {
              type: "image/webp",
              quality: 0.92,
            })
          );
        }}
      >
        Use photo
      </Button>
    </Dialog.Footer>
  );
}

export function AvatarUploader() {
  const [src, setSrc] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function pick(file: File) {
    const url = URL.createObjectURL(file);
    setSrc((old) => {
      if (old) URL.revokeObjectURL(old);
      return url;
    });
  }

  return (
    <>
      <button
        type="button"
        aria-label="Change profile photo"
        onClick={() => input.current?.click()}
      >
        <Avatar size="lg">
          {avatar ? <AvatarImage src={avatar} alt="Profile photo" /> : null}
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pick(f);
        }}
      />
      <Dialog.Root
        open={src !== null}
        onOpenChange={(open) => {
          if (!open) setSrc(null);
        }}
      >
        {src ? (
          <CropStep
            fileUrl={src}
            onCancel={() => setSrc(null)}
            onSave={(blob) => {
              const url = URL.createObjectURL(blob);
              setAvatar((old) => {
                if (old) URL.revokeObjectURL(old);
                return url;
              });
              setSrc(null);
              // Or: await upload(file) then refresh avatar
            }}
          />
        ) : null}
      </Dialog.Root>
    </>
  );
}
```

Notes: `Cropper.Root` wraps `Dialog.Panel` so the footer controls read `useCropper()` context outside the scrollable content; context flows through `DialogPanel`'s portal. `Dialog.Footer`/`Header`/`Content` are existing erbium exports (`packages/ui/src/components/dialog.tsx:210-221`). Avatar's silhouette comes from its own radius (squircle by default, `rounded-full` for a circle); the frame's `rounded-full` class is the crop guide, so the stored file is a square reusable with any Avatar radius. Revoke object URLs when replacing/closing. For progress/retry use `useUploadStore` (below).

### 7.2 File upload pipeline (any variant)

Use the headless `Dropzone`/`upload` primitives instead of baking file intake into the cropper:

```tsx
const [store] = useState(() =>
  createUploadStore({ upload: (file) => api.uploadAvatar(file) })
);

<Dropzone.Root
  accept="image/*"
  maxFiles={1}
  onFiles={(files) => {
    const file = files[0];
    if (!file) return;
    setEditorUrl(URL.createObjectURL(file));
  }}
>
  <Dropzone.Trigger>Choose photo</Dropzone.Trigger>
</Dropzone.Root>;

// After Apply (from a control inside Cropper.Root using useCropper().state.crop):
const blob = await getCroppedBlob(img, crop, {
  type: "image/webp",
  quality: 0.92,
});
const id = store.add([new File([blob], "avatar.webp", { type: blob.type })]);
// Render progress/retry with useUpload(store, id) and Attachment.
```

### 7.3 Cover/banner editor with controls (frame model)

```tsx
<Cropper.Root aspectRatio={3 / 1} maxZoom={5}>
  <Cropper.Viewport aria-label="Crop cover" className="h-48 w-full rounded-lg">
    <Cropper.Image src={coverUrl} alt="" />
    <Cropper.Frame className="border-2 border-white" />
    <Cropper.Description />
  </Cropper.Viewport>
  <CropperControls />{" "}
  {/* UI convenience, or your own Slider + Button with useCropper() */}
</Cropper.Root>
```

`CropperControls` (UI layer, optional) renders a zoom slider (`state.minZoom/maxZoom/zoom`, `actions.setZoom`), rotate CCW/CW (`actions.rotate(±90)`), flip H/V (`actions.flip("x" | "y")`), reset (`actions.reset()`), each with a label and 44px touch target. On apply, use `state.crop` and `getCroppedBlob` with `maxSize={{ width: 2400 }}`.

### 7.4 Free-form crop editor with aspect presets (selection model)

```tsx
function FreeformEditor({ src }: { src: string }) {
  const [aspect, setAspect] = useState<number | undefined>(undefined);

  return (
    <>
      <div role="group" aria-label="Crop aspect ratio">
        <Button
          aria-pressed={aspect === undefined}
          onClick={() => setAspect(undefined)}
        >
          Free
        </Button>
        <Button aria-pressed={aspect === 1} onClick={() => setAspect(1)}>
          1:1
        </Button>
        <Button
          aria-pressed={aspect === 4 / 3}
          onClick={() => setAspect(4 / 3)}
        >
          4:3
        </Button>
        <Button
          aria-pressed={aspect === 16 / 9}
          onClick={() => setAspect(16 / 9)}
        >
          16:9
        </Button>
      </div>
      <Cropper.Root aspectRatio={aspect} minSize={64}>
        <Cropper.Viewport
          aria-label="Crop image"
          className="h-[min(60dvh,32rem)] w-full"
        >
          <Cropper.Image src={src} alt="" />
          <Cropper.Selection className="border-2 border-white">
            <Cropper.Handles />
          </Cropper.Selection>
          <Cropper.Description />
        </Cropper.Viewport>
      </Cropper.Root>
    </>
  );
}
```

Changing `aspectRatio` is lifting state in the parent: the core re-clamps the crop around its centre and keeps the crop inside the image without emitting a change (controlled values are clamped for render, not mutated). Presets/custom aspect pickers are consumers of `aspectRatio`/controlled re-render and `state.aspectRatio`, not extra primitive props.

### 7.5 Dialog-based editor shell

Use the erbium `Dialog` (`Dialog.Root` → `Dialog.Panel` → `DialogHeader`/`DialogContent`/`DialogFooter`): focus trap, Escape/backdrop close, scroll lock and page hotkey suspension (`ModalHotkeysScope`) are handled. Give the Viewport a bounded height (`className="h-[min(60dvh,28rem)] w-full"` or `aspect-square`) so the dialog scroll area never scrolls while panning; wheel over the Viewport is prevented; pointer capture keeps drags alive outside the viewport; cropper shortcuts apply only while Viewport is focused, avoiding dialog-level hotkey collisions.

---

## 8. Open questions and risks

1. **Overlay-derived model**: rendering `Frame` vs `Selection` chooses the model (no `mode` prop). Confirm this implicit selection is preferred over an explicit `mode` prop; the implementation sets the model in a layout effect before paint and SSR defaults to frame.
2. **No `shape` prop**: circle is styling on `Frame`/`Selection` plus the output helper's `shape` option; confirm (avatar uses `aspectRatio={1}` + `className="rounded-full"`).
3. **Workspace zoom not controlled**: selection-mode view zoom/pan is presentation state (read `state.zoom`, call `actions.setZoom`, reset via `actions.reset`); confirm no `view`/defaultView controlled API is needed.
4. **Single `minSize` number** (oriented px, default 16) instead of min/max width/height objects; max is the image bounds, output limits via helper `maxSize`. Confirm.
5. **Wheel opt-out via `onWheel` + `preventDefault()`** instead of a `wheelZoom` prop; confirm the implementation calls the consumer handler first and skips zoom when defaultPrevented.
6. **Flip shortcuts**: `H`/`V` conflict with nothing in the Viewport, but confirm preferred keys or leave flips to controls only.
7. **`CropperControls` scope**: ship a UI convenience with zoom/rotate/flip/reset (recommended) vs docs-only composition; aspect picker stays a consumer/block-level pattern.
8. **Optional rotation beyond 90°**: confirmed non-goal now; keep core `rotateCrop`/`getOutputPlan` parameterised by angle so a future free-angle mode can extend the transform matrix without changing the value type in v1.
9. **iOS/Safari verification**: pointer capture + `touch-action:none` + `gesturestart` prevention + pinch/pan on real iOS Safari (including inside Dialog). Chromium is not a substitute.
10. **EXIF orientation / large photos / HEIC**: browser display orientation vs canvas drawing orientation can differ across engines (inferred risk); test phone photos end-to-end. 12 MP+ media on low-end mobile for texture memory (one transformed image element, natural-size layout).
11. **CORS**: external images need `crossOrigin="anonymous"` + server headers for `getCroppedBlob`; clear error and docs required.
12. **Media change with controlled value**: `value` is in natural pixels of the current media; swapping `src` without resetting `value` clamps the old rect into the new media. Confirm Root should not reset on `src` change (document reset/`key` usage).
13. **Announcements localisation**: `getAnnouncement` is the single i18n hook (Description children cover instructions); confirm enough without a full `messages` object.
14. **Bundle measurement**: estimates (~5–7 kB component + ~1 kB helper) need verifying after build; target ≤7 kB gzip component entry, no new deps.

---

## 9. Suggested implementation plan

Small, independently verifiable steps. Each step ends with tests/checks.

1. **Core types + frame-model geometry** (`packages/react/src/cropper/core.ts`, `core.test.ts`): types (`CropperValue`, `CropperCrop`, `CropRect`), oriented size, default crop, clamp, base crop, frame pan/zoom-at-point, rotation/flip remap. Pure, server-safe tests first.
2. **Core selection-model geometry**: move, handle resize (8 handles, aspect free/locked, `minSize`/bounds), workspace view fit/clamp/zoom-at-point/pan, `getDefaultValue`, `getOutputPlan`. Property tests; validate against formulas in §2.7.
3. **Output helpers** (`output.ts`, `output.test.ts`): `getCroppedCanvas`, `getCroppedBlob`, rotation×flip draw order, circle mask, `maxSize`, MIME/quality, CORS error; fake 2D context tests.
4. **Headless parts skeleton** (`parts.tsx`, `client.ts`, `index.ts`): context + overlay model registration (`Frame`/`Selection`), Root controlled value with `useControlledState`/`createChangeDetails`/commit, Viewport + ResizeObserver, Image/Video load, Frame/Selection/Handles/Handle/Description with `useRender`/`mergeProps`/state functions/data attrs/CSS vars, `useCropper()` returning `{ state, actions }`.
5. **Gesture engine** in `parts.tsx` (or internal `interaction.ts`): pointer capture + pointer map; frame pan; selection move/resize/handle logic; pinch re-baseline + midpoint zoom/pan; native wheel passive:false + idle commit + consumer `onWheel` opt-out; gesturestart guard. Tests with stubbed jsdom geometry/pointers.
6. **Keyboard + accessibility**: focusability, role/instructions/Description, keyboard map per model (arrows, Shift, Alt+arrows resize, +/-, R/Shift+R, H/V), announcements, disabled/readOnly; interaction/a11y tests.
7. **Entry wiring + SSR tests**: `entries.json` facade (`"cropper/index": "cropper/client"`), `package.json#exports` and `publishConfig.exports`, manifest test, `cropper-server.test.tsx`; update `packages/react/README.md` tables/section; `vp run react:test`.
8. **UI layer** (`packages/ui/src/components/cropper.tsx`, `styles/cropper.css`, import in `globals.css`): flat styled parts with `data-slot`s, mask/grid/rounded/focus ring/skeleton hints, handle visuals + per-position cursors via `data-position`, 44px coarse-pointer hit slop, selection border, optional `CropperControls` (Slider + Button + rotate/flip/reset, labels, touch targets).
9. **Docs + stories**: `packages/content/react/cropper.md` (variants, value model, anatomy, keyboard table, styling hooks, helpers/API tables, link to styled page), `packages/content/react/index.md` tables, `packages/content/components/cropper/index.md` + `<variant>.md` files (avatar frame, free selection, locked aspect, controlled, video, rounded, upload dialog), `packages/showcase/src/cropper/catalog.tsx` + examples, `sections.json`; mirror `packages/content/components/slider` structure.
10. **Integration demos**: Avatar upload Dialog, cover editor with controls, free-form aspect editor, Dropzone/upload store example; ship a reusable block only if the team wants it.
11. **Verification**: `vp check` edited files, `vp exec stylelint` CSS, `vp fmt --check` markdown/json, `vp run registry` + `registry:check`, `vp run ready`; measure built gzip size against target; real-device pass (iOS Safari + Android Chrome) for drag/pinch/scroll lock/handles/focus; then release note as `feat(cropper): …`.
