---
title: "@erbium-ui/react"
description: "Unstyled React primitives for Carousel, Cascader, Cropper, Data Table, Filters, Editable, Message Scroller, Pagination, QR Code, Reduced Motion, Relative Time, Segmented Control, Selection Popover, Slider, Stepper, Streaming Response, Tag Creation, Truncate, and Video Player."
---

`@erbium-ui/react` provides the state, interactions, and accessibility behind Erbium components. Install it as an npm dependency to build those interfaces with your own markup and styles. The primitives handle behavior such as keyboard navigation, focus management, and selection.

Install styled Erbium components through the [Erbium registry](/docs/installation) for ready-to-use layouts and styles you can customize in your project. Registry items that use these primitives install `@erbium-ui/react` as a dependency.

## Choose an implementation

| Pattern | Build your own design | Use Erbium’s design |
| --- | --- | --- |
| Browse a sequence of slides | [Unstyled Carousel](/docs/react/carousel) | [Styled Carousel](/docs/components/carousel) |
| Take files by drop, paste or picker | [Unstyled Dropzone](/docs/react/dropzone) | [Styled Dropzone](/docs/blocks/dropzone) |
| Upload files with progress | [Unstyled Upload](/docs/react/upload) | [Styled Dropzone](/docs/blocks/dropzone) |
| Compose and send a prompt | [Unstyled Composer](/docs/react/composer) | [Styled Composer](/docs/blocks/composer) |
| Preview mentioned resources | [Unstyled Reference Preview](/docs/react/reference-preview) | [Styled Reference Preview](/docs/editor/reference-preview) |
| Attach uploads to a draft | [Unstyled Attachment Manager](/docs/react/attachment-manager) | [Styled Dropzone](/docs/blocks/dropzone) |
| Crop an image or a video frame | [Unstyled Cropper](/docs/react/cropper) | [Styled Cropper](/docs/components/cropper) |
| Pick from a tree of options | [Unstyled Cascader](/docs/react/cascader) | [Styled Cascader](/docs/components/cascader) |
| Search, sort and page rows | [Unstyled Data Table](/docs/react/data-table) | [Styled Data Table](/docs/blocks/data-table) |
| Filter a list or table | [Unstyled Filters](/docs/react/filters) | [Styled Filters](/docs/blocks/filters) |
| Edit a block document | [Unstyled Editor](/docs/react/editor) | [Styled Block Editor](/docs/blocks/block-editor) |
| Edit text in place | [Unstyled Editable](/docs/react/editable) | [Styled Editable](/docs/components/editable) |
| Scroll a chat transcript | [Unstyled Message Scroller](/docs/react/message-scroller) | [Styled Message Scroller](/docs/components/message-scroller) |
| Navigate between pages | [Unstyled Pagination](/docs/react/pagination) | [Styled Pagination](/docs/components/pagination) |
| Show a link as a scannable code | [Unstyled QR Code](/docs/react/qr-code) | [Styled QR Code](/docs/components/qr-code) |
| Respect the system motion preference | [Reduced Motion](/docs/react/reduced-motion) | [Use Reduced Motion](/docs/hooks/use-reduced-motion) |
| Say how long ago something happened | [Unstyled Relative Time](/docs/react/relative-time) | [Styled Relative Time](/docs/components/relative-time) |
| Pick one of a few options side by side | [Unstyled Segmented Control](/docs/react/segmented-control) | [Styled Segmented Control](/docs/components/segmented-control) |
| Act on selected text | [Unstyled Selection Popover](/docs/react/selection-popover) | [Styled Selection Popover](/docs/components/selection-popover) |
| Compare values and trends | [Unstyled Chart](/docs/react/chart) | [Styled Chart](/docs/charts/chart) |
| Pick a value on a track | [Unstyled Slider](/docs/react/slider) | [Styled Slider](/docs/components/slider) |
| Inspect a session | [Session](/docs/react/session) | [Trace](/docs/blocks/trace) |
| Read a streamed reply | [Unstyled Streaming Response](/docs/react/streaming-response) | [Styled Streaming Response](/docs/blocks/streaming-response) |
| Walk through a multi-step flow | [Unstyled Stepper](/docs/react/stepper) | [Styled Stepper](/docs/components/stepper) |
| Navigate within a document | [Unstyled Table of Contents](/docs/react/table-of-contents) | [Styled Table of Contents](/docs/components/table-of-contents) |
| Type tags into a multiple combobox | [Unstyled Tag Creation](/docs/react/tag-creation) | [Styled Combobox tags](/docs/components/combobox#tags) |
| Cut off text that runs out of room | [Unstyled Truncate](/docs/react/truncate) | [Styled Truncate](/docs/components/truncate) |
| Play a video | [Unstyled Video Player](/docs/react/video-player) | [Styled Video Player](/docs/blocks/video-player) |

## Installation

```bash
npm install @erbium-ui/react @base-ui/react
```

React 19.2 or later and `@base-ui/react` 1.9 or later are peer dependencies. Video Player also needs `@videojs/react` and `@tanstack/react-hotkeys`, which you install only if you use it.

## Entry points

Import components, hooks, types and helpers from the same feature path. For example, a route loader can use `getPagination` and a client component can use `Pagination.Root`. Both import from `@erbium-ui/react/pagination`.

| Import | Client | Server or client |
| --- | --- | --- |
| `@erbium-ui/react/composer` | `Composer`, session and submission hooks | `decideComposerAction`, `createComposerDelivery`, `canSubmit` |
| `@erbium-ui/react/reference-preview` | `useReferenceGallery` | `referenceKey`, `collectGallery` |
| `@erbium-ui/react/attachment-manager` | `useAttachmentManager` and hooks | `createAttachmentManager` |
| `@erbium-ui/react/carousel` | `Carousel` and hooks | Keys, targets and autoplay timing |
| `@erbium-ui/react/cascader` | `Cascader` | — |
| `@erbium-ui/react/cropper` | `Cropper` and `useCropper` | Crop export |
| `@erbium-ui/react/data-table` | `useDataTableState`, `useDataTableQuery` and `useDataTableUpkeep` | Query and URL helpers |
| `@erbium-ui/react/dropzone` | `Dropzone` and `useDropzone` | File rules and size formatting |
| `@erbium-ui/react/editable` | `Editable` | — |
| `@erbium-ui/react/editor` | Editor parts, commands and hooks | — |
| `@erbium-ui/react/editor/presets/block` | Block editor preset | — |
| `@erbium-ui/react/editor/reference` | — | Inline references, attachments and agent projection |
| `@erbium-ui/react/filters` | `Filters`, adapters and hooks | Rules, matching and URL helpers |
| `@erbium-ui/react/image` | `Image` | Image loaders and `getImageProps` |
| `@erbium-ui/react/message-scroller` | `MessageScroller` and hooks | Types |
| `@erbium-ui/react/pagination` | `Pagination` and hooks | `getPagination` |
| `@erbium-ui/react/qr-code` | `QRCode` and `useQRCode` | QR encoding and SVG paths |
| `@erbium-ui/react/reduced-motion` | `useReducedMotion` | `prefersReducedMotion` and `REDUCED_MOTION_QUERY` |
| `@erbium-ui/react/relative-time` | `RelativeTime` and hooks | Date, time and locale helpers |
| `@erbium-ui/react/segmented-control` | `SegmentedControl.Indicator` | Indicator measurements |
| `@erbium-ui/react/selection-popover` | `SelectionPopover`, store and hooks | Selection rectangles and anchors |
| `@erbium-ui/react/chart` | `Chart` and `useChartSeries` | Accessible plots, series visibility and value formatting |
| `@erbium-ui/react/slider` | `Slider` and `useSlider` | Scales, steps and marks |
| `@erbium-ui/react/stepper` | `Stepper`, hooks and form adapter | Flow state machine |
| `@erbium-ui/react/session` | — | Session types and command helpers |
| `@erbium-ui/react/streaming-response` | — | Response status and URL checks |
| `@erbium-ui/react/table-of-contents` | `TableOfContents`, sources and hooks | Active entry and nesting levels |
| `@erbium-ui/react/tag-creation` | `useTagCreation` | Splitting and validating tags |
| `@erbium-ui/react/truncate` | `Truncate.Root` | Overflow checks and middle splits |
| `@erbium-ui/react/upload` | `useUploadStore` and hooks | `createUploadStore` |
| `@erbium-ui/react/video-player` | `VideoPlayer` and hooks | — |
| `@erbium-ui/react/video-player/hls` | `HlsVideo` | — |

In React Server Components, compose interactive parts and hooks in a client component. You can call the helpers in the last column directly in server code.

## Conventions

The primitives follow Base UI's conventions, so they compose with Base UI parts and with each other.

- **Parts.** Compose the pieces you need, such as `Cascader.Root` and `Cascader.Trigger`. Each reference shows the parts and when they render.
- **`render`.** Every part that renders an element takes `render`, an element or a function of props and state, to replace its element: `render={<MyButton />}` or `render={(props, state) => <a {...props} />}`.
- **`className`.** Pass a string, or a state callback on parts that support it.
- **Data attributes.** Parts expose their state as `data-*` attributes, such as `data-editing` or `data-current`, for styling without JavaScript.
- **Controlled or uncontrolled.** State props come in `value`, `defaultValue` and `onValueChange` sets. Use the controlled value and its change callback when your application owns the state.
- **Change details.** State-change callbacks that support change details receive `(value, details)`. `details.reason` says what caused the change, `details.event` is the DOM event, and `details.cancel()` rejects the change.
