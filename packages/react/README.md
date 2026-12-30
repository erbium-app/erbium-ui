# @erbium-ui/react

Unstyled, accessible React primitives for components that hold real behavior: carousels, cascading selects, image croppers, data tables, filter builders, inline editing, chat transcript scrolling, pagination, QR codes, relative times, segmented controls, selection popovers, sliders, multi-step flows, streamed replies, typed tags, truncated text and video players. Each primitive is a set of parts in the style of [Base UI](https://base-ui.com): you render the parts, style them with `className`, and read their state from `data-*` attributes.

Erbium UI's styled components are built on these primitives. Use this package directly when you want the behavior with your own design.

## Install

```sh
npm install @erbium-ui/react @base-ui/react
```

React 19.2 or later and `@base-ui/react` 1.9 or later are peer dependencies. Video Player also needs `@videojs/react` and `@tanstack/react-hotkeys`, optional peers you install only if you use it.

## Entry points

Import components, hooks, types and helpers from the same feature path. For example, a route loader can use `getPagination` and a client component can use `Pagination.Root`. Both import from `@erbium-ui/react/pagination`.

| Import | Client | Server or client |
| --- | --- | --- |
| `@erbium-ui/react/composer` | `Composer`, session and submission hooks | `decideComposerAction`, `createComposerDelivery`, `canSubmit` |
| `@erbium-ui/react/reference-preview` | `useReferenceGallery` | `referenceKey`, `collectGallery` |
| `@erbium-ui/react/attachment-manager` | `useAttachmentManager` and hooks | `createAttachmentManager` |
| `@erbium-ui/react/carousel` | `Carousel` and hooks | Keys, targets and autoplay timing |
| `@erbium-ui/react/cascader` | `Cascader` | — |
| `@erbium-ui/react/cropper` | `Cropper`, `SelectionCropper` and `useCropper` | Crop export |
| `@erbium-ui/react/data-table` | `useDataTableState`, `useDataTableQuery` and `useDataTableUpkeep` | Query and URL helpers |
| `@erbium-ui/react/dropzone` | `Dropzone` and hooks | `checkFiles` |
| `@erbium-ui/react/editable` | `Editable` | — |
| `@erbium-ui/react/editor` | Editor parts and hooks | Command helpers |
| `@erbium-ui/react/editor/blocks` | — | Toggle, callout and table blocks for pages |
| `@erbium-ui/react/editor/schema` | — | Server-side block document parsing |
| `@erbium-ui/react/editor/markdown` | — | Markdown serialization |
| `@erbium-ui/react/editor/presets/block` | Block editor preset | — |
| `@erbium-ui/react/editor/presets/composer` | — | Composer preset |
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
| `@erbium-ui/react/streaming-response` | — | Session activity and URL checks |
| `@erbium-ui/react/table-of-contents` | `TableOfContents`, sources and hooks | Active entry and nesting levels |
| `@erbium-ui/react/tag-creation` | `useTagCreation` | Splitting and validating tags |
| `@erbium-ui/react/truncate` | `Truncate.Root` | Overflow checks and middle splits |
| `@erbium-ui/react/upload` | `useUploadStore` and hooks | `createUploadStore` |
| `@erbium-ui/react/video-player` | `VideoPlayer` and hooks | — |
| `@erbium-ui/react/video-player/hls` | `HlsVideo` | — |

In React Server Components, compose interactive parts and hooks in a client component. You can call the helpers in the last column directly in server code.

## Composer

Use `Composer.Root`, `Composer.Input` and `Composer.Submit` from `@erbium-ui/react/composer` for one Tiptap draft per `scopeKey`. Configure `plugins` and `attachments` once on the root. Use `useComposerActions()`, `useComposerAvailability()` `useComposerAttachments()` and `useComposerTools()` for custom controls. Use `useComposerQueueActions()` for queue rows and `useComposerShortcut()` for draft shortcuts. In a chat, pass the view, capabilities and command handler to `useSessionComposer()` and its result to the root as `session`: the submit button then sends, queues, stops or resumes as the chat needs. Otherwise resolve `onSubmit(message)` to accept a captured message or supply `delivery.submit` for operation receipts and reconciliation. Only acceptance of an unchanged draft resets editor history.

## Reference Preview

Use `useReferenceGallery()` from `@erbium-ui/react/reference-preview` to register triggers and return focus. Call `collectGallery` with the triggers, opened reference and resolver for one ordered slide per resource. This entry works without Tiptap.

## Attachment Manager

Use `useAttachmentManager({ scope, upload })` from `@erbium-ui/react/attachment-manager` for one draft. Read the ordered list with `useAttachments(manager)`. Call `manager.sync(references)` after editor changes so Undo can restore detached files. Check `manager.blockers()` before sending and call `release()` only when Undo can no longer restore those files.

## Dropzone

Wrap a `Dropzone.Trigger` in `Dropzone.Root` from `@erbium-ui/react/dropzone`. Set `target="page"` for a fallback destination outside local zones. The `onFiles(files, details)` callback receives accepted files and reports individual rejections in `details.rejected`. Use `checkFiles` for the same validation outside React.

## Upload

Use `useUploadStore({ upload })` from `@erbium-ui/react/upload` with a host-provided handler. Call `store.add(files)` and render one card per id from `useUploadIds(store)`. Subscribe inside each card with `useUpload(store, id)` to isolate progress updates. The handler should honor cancellation and resolve only when the file is ready.

## Editor

Compose a Tiptap editing surface with `Editor`, `EditorToolbar`, `EditorSelectionPopover`, `EditorLink`, `EditorSlashMenu`, and `EditorBlockMenu`, each named with Base UI's parts. `EditorSelectionPopover.Root` follows the editor's selection with the [Selection Popover](#selection-popover) parts. Use the block preset for a managed instance or pass an existing editor to Root. Install Tiptap Core, React, PM, Suggestion, `@tiptap/extension-node-range`, and the Drag Handle extensions (including the React Drag Handle) for the editor entry. The block preset also requires `@tiptap/extension-code-block` for its optional code frame. Both presets use Starter Kit, List, Highlight, `@tiptap/markdown` and `marked` for their shared Markdown clipboard dialect.

For multiline prompts, import `createComposerExtensions` from `@erbium-ui/react/editor/presets/composer`. Each editor keeps its own history. Import `serializeMarkdown` from `@erbium-ui/react/editor/markdown` and call `serializeMarkdown(editor.getJSON())` when submitting a prompt. For prompts that mention images or other host resources, add `createEditorReferenceExtensions()` from `@erbium-ui/react/editor/reference` and submit `projectEditorReferences(snapshot)` instead.

See the [Editor docs](https://ui.erbium.app/docs/react/editor) for usage.

## Carousel

Slides that move by drag, buttons, keys, indicators and autoplay. `onValueChange` reports a reason with each move and can cancel it; a canceled drag springs back. Arrow keys follow the reading direction in both orientations, slides are named "1 of 5", and a hidden status announces each move. `Carousel.Autoplay` is the button that starts and stops a timer, which waits while the pointer or focus is inside. Embla Carousel does the scrolling, but its API stays internal.

```tsx
import { Carousel } from "@erbium-ui/react/carousel";

export const Products = () => (
  <Carousel.Root aria-label="Featured products" loop>
    <Carousel.Viewport>
      <Carousel.Track className="track">
        <Carousel.Slide className="slide">One</Carousel.Slide>
        <Carousel.Slide className="slide">Two</Carousel.Slide>
      </Carousel.Track>
    </Carousel.Viewport>
    <Carousel.Previous aria-label="Previous slide">‹</Carousel.Previous>
    <Carousel.Next aria-label="Next slide">›</Carousel.Next>
    <Carousel.Autoplay aria-label="Play or pause slides" />
  </Carousel.Root>
);
```

Lay the track out with flex and size slides with `flex-basis`.

## Cropper

Crops an image or a video frame by pointer, pinch, wheel and keyboard. `Cropper` is a fixed window the media moves under, and `SelectionCropper` a box that is resized over it. The value is in the media's own pixels, and `useCropper().actions.getBlob()` saves the crop.

```tsx
import { Cropper } from "@erbium-ui/react/cropper";

<Cropper.Root aspectRatio={1}>
  <Cropper.Viewport aria-label="Crop photo" className="viewport">
    <Cropper.Image src="/photo.jpg" />
    <Cropper.Frame className="frame" />
  </Cropper.Viewport>
</Cropper.Root>;
```

See the [Cropper docs](https://ui.erbium.app/docs/react/cropper) for usage.

## Cascader

A select whose options form a tree. One popup shows one level at a time; a branch opens its level in place, and search finds options at any depth below the open level.

```tsx
import { Cascader } from "@erbium-ui/react/cascader";

const places = [
  {
    value: "europe",
    label: "Europe",
    children: [
      { value: "berlin", label: "Berlin" },
      { value: "paris", label: "Paris" },
    ],
  },
];

export const PlacePicker = () => (
  <Cascader.Root items={places} searchable name="place">
    <Cascader.Trigger>
      <Cascader.Value placeholder="Pick a place" />
    </Cascader.Trigger>
    <Cascader.Portal>
      <Cascader.Positioner>
        <Cascader.Popup>
          <Cascader.Back />
          <Cascader.Search />
          <Cascader.Empty>No results</Cascader.Empty>
          <Cascader.List>
            <Cascader.Level>
              <Cascader.Rows>
                {(row) => (
                  <Cascader.Item row={row}>
                    <Cascader.ItemIndicator />
                    {row.node.label}
                    <Cascader.ItemTrail />
                    <Cascader.ItemCount />
                  </Cascader.Item>
                )}
              </Cascader.Rows>
            </Cascader.Level>
          </Cascader.List>
        </Cascader.Popup>
      </Cascader.Positioner>
    </Cascader.Portal>
  </Cascader.Root>
);
```

Pass `multiple` to pick any number of leaves. Node `data` carries whatever your design renders with a node, such as an icon or a description, and is typed through `Cascader.Rows`.

The full API reference, keyboard map and data attributes are on the [documentation site](https://ui.erbium.app/docs/react).

## Data Table

The state behind a table or list that is searched, filtered, sorted and paged, in the browser or by a server. It returns options for TanStack Table v9 and renders nothing.

```tsx
import {
  useDataTableState,
  useDataTableUpkeep,
} from "@erbium-ui/react/data-table";
import { useTable } from "@tanstack/react-table";

const state = useDataTableState({ columns, data: tasks });
const table = useTable({ features, columns, ...state.tableOptions });
useDataTableUpkeep(table, state);
```

Set `mode: "server"` when a server answers the query. Typing then shows at once and reaches the query after a pause, and `state.request.status` tells a first load from a later one.

## Filters

A filter builder for lists and tables. Rules are plain JSON in the same shape as TanStack Table's column filters, so they can live in a table, in the URL or on a server.

```tsx
import { Filters, useListFilters } from "@erbium-ui/react/filters";

const fields = {
  title: { type: "text", label: "Title", value: (task: Task) => task.title },
  estimate: {
    type: "number",
    label: "Estimate",
    value: (task: Task) => task.estimate,
  },
};

export const TaskList = ({ tasks }: { tasks: Task[] }) => {
  const { filters, items } = useListFilters({ items: tasks, fields });

  return (
    <Filters.Root filters={filters}>
      {filters.active.map((field) => (
        <Filters.Field key={field.id} id={field.id}>
          <Filters.Value />
          <Filters.Remove>×</Filters.Remove>
        </Filters.Field>
      ))}
      <Filters.Clear>Clear</Filters.Clear>
      <TaskTable tasks={items} />
    </Filters.Root>
  );
};
```

`useTableFilters(table)` reads a TanStack table instead, and `useFilterSearch` keeps the rules in the URL. `useFieldPicker` and `useOptionPicker` return props for a multiple `Cascader.Root`, which adds filters and picks options. Types such as `FilterOption<{ icon: string }>` add the fields your design reads; they are always optional.

## Editable

Text that reads as text and becomes an input in place. Enter commits, Escape cancels, and blur commits; focus returns to the part that started editing.

```tsx
import { Editable } from "@erbium-ui/react/editable";

<Editable.Root
  defaultValue="Untitled"
  onValueChange={(value, { reason }) => save(value)}
>
  <Editable.Preview />
  <Editable.Input aria-label="Title" />
</Editable.Root>;
```

## Message Scroller

The scrolling behind a chat transcript. With `autoScroll` it follows a streamed reply while the reader is at the end, and only the reader's movement toward the start lets go. A new `scrollAnchor` row is held near the top while its reply grows. The reader's place holds as content changes above it or older messages load. Pass a router's saved place as `restoreScrollTop`.

```tsx
import { MessageScroller } from "@erbium-ui/react/message-scroller";

<MessageScroller.Root autoScroll defaultScrollPosition="last-anchor">
  <MessageScroller.Viewport>
    <MessageScroller.Content aria-busy={streaming || undefined}>
      {messages.map((message) => (
        <MessageScroller.Item
          key={message.id}
          messageId={message.id}
          scrollAnchor={message.role === "user"}
        >
          {message.text}
        </MessageScroller.Item>
      ))}
    </MessageScroller.Content>
  </MessageScroller.Viewport>
  <MessageScroller.Button>Latest</MessageScroller.Button>
</MessageScroller.Root>;
```

## Pagination

Page controls laid out so the number of items stays the same as the page moves. With `onPageChange` the parts are buttons; with `getPageHref`, or a router link passed through `render`, they are links.

```tsx
import { Pagination } from "@erbium-ui/react/pagination";

<nav aria-label="Pagination">
  <Pagination.Root page={page} pageCount={20} onPageChange={setPage}>
    <Pagination.List>
      <Pagination.Previous />
      <Pagination.Items>
        {(item) =>
          item.type === "page" ? (
            <Pagination.Page key={item.page} page={item.page} />
          ) : (
            <Pagination.Ellipsis key={item.key} />
          )
        }
      </Pagination.Items>
      <Pagination.Next />
    </Pagination.List>
  </Pagination.Root>
</nav>;
```

## QR Code

A QR code drawn from SVG parts, with a clear area for a logo and export to PNG or SVG in the colors CSS gives it. It renders on the server.

```tsx
import { QRCode } from "@erbium-ui/react/qr-code";

<QRCode.Root value="https://example.com">
  <QRCode.Svg aria-label="Scan to open example.com">
    <QRCode.Background />
    <QRCode.Modules />
    <QRCode.EyeFrames />
    <QRCode.EyeCenters />
  </QRCode.Svg>
  <QRCode.Download>Download</QRCode.Download>
</QRCode.Root>;
```

## Reduced Motion

Use `useReducedMotion()` from `@erbium-ui/react/reduced-motion` to follow the system setting in a component. For an event handler, call `prefersReducedMotion()` from `@erbium-ui/react/reduced-motion` when the action starts. Both return `false` on the server.

## Relative Time

A live `<time>` such as "3 hours ago" in any locale, with its `lang` and `dir`, a shared timer and clean hydration.

```tsx
import { RelativeTime } from "@erbium-ui/react/relative-time";

<RelativeTime.Provider date={comment.createdAt} locale="fa-IR">
  <RelativeTime.Root />
  <RelativeTime.Absolute />
</RelativeTime.Provider>;
```

## Segmented Control

A sliding indicator for segments whose behavior comes from Base UI: a Radio Group for a value, a Toggle Group for a mode that can be cleared, or links for navigation. Base UI's `Tabs.Indicator` only follows tabs, so this one follows the active direct child of any control: `data-checked`, `data-pressed` or `aria-current="page"`.

```tsx
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { SegmentedControl } from "@erbium-ui/react/segmented-control";

export const BillingPeriod = () => (
  <RadioGroup
    aria-label="Billing period"
    defaultValue="monthly"
    className="track"
  >
    <Radio.Root value="monthly">Monthly</Radio.Root>
    <Radio.Root value="yearly">Yearly</Radio.Root>
    <SegmentedControl.Indicator className="indicator" />
  </RadioGroup>
);
```

The indicator sets `--active-segment-left`, `--active-segment-top`, `--active-segment-width` and `--active-segment-height`, measured inside the control, and stays `hidden` until a segment is active. Position it absolutely in the control and transition `translate`, `width` and `height`.

## Selection Popover

Popovers beside a selection, one view at a time. The default view, such as a toolbar, opens once the pointer is released and follows the selection. Other views, such as a prompt panel, take focus and hold the selection: it stays highlighted while focus is in them, and Escape returns to the toolbar with the selection restored. Each view is a Base UI popover, so it tracks its anchor through scrolling and layout changes.

```tsx
import {
  SelectionPopover,
  useDomSelectionSource,
} from "@erbium-ui/react/selection-popover";

export const Transcript = ({ children }: { children: ReactNode }) => {
  const container = useRef<HTMLDivElement>(null);
  const source = useDomSelectionSource(container);

  return (
    <>
      <div ref={container}>{children}</div>
      <SelectionPopover.Root source={source}>
        <SelectionPopover.View value="toolbar">
          <SelectionPopover.Portal>
            <SelectionPopover.Positioner side="top" sideOffset={8}>
              <SelectionPopover.Popup className="toolbar">
                <button type="button">Quote</button>
              </SelectionPopover.Popup>
            </SelectionPopover.Positioner>
          </SelectionPopover.Portal>
        </SelectionPopover.View>
      </SelectionPopover.Root>
    </>
  );
};
```

Open other views with `useSelectionPopover().setView(name)`, and anchor them to `anchors.block` for panels as wide as the selected block. Style a held selection with `::highlight(selection-popover)`. In a Tiptap editor, use `EditorSelectionPopover.Root` from the editor entry. `useEditorSelectionTarget()` keeps a draft attached to its original selection through edits. For an existing thread, pass a selection reader to `createEditorSelectionAnchor(editor, readSelection)` and anchor a popover without moving the caret.

## Slider

Base UI's slider with uneven `steps`, a `"log"` or custom `scale`, and `marks`. Callbacks, form values and announced values stay real values while Base UI runs on track positions.

```tsx
import { Slider } from "@erbium-ui/react/slider";

<Slider.Root scale="log" min={20} max={20000} defaultValue={440} marks>
  <Slider.Control>
    <Slider.Track>
      <Slider.Indicator />
    </Slider.Track>
    <Slider.Marks>{(mark) => <Slider.Mark mark={mark} />}</Slider.Marks>
    <Slider.Thumbs aria-label="Frequency" />
  </Slider.Control>
</Slider.Root>;
```

## Stepper

A multi-step flow: steps identified by id, required, optional, disabled or a final review, with guards that check the current step before it is left. The flow is a pure state machine in `@erbium-ui/react/stepper`; every action resolves to a result with a reason, and only one move runs at a time.

```tsx
import { Stepper } from "@erbium-ui/react/stepper";

<Stepper.Root
  steps={[{ id: "account" }, { id: "extras", optional: true }]}
  guard={check}
>
  <Stepper.List aria-label="Checkout">
    <Stepper.Item value="account">
      <Stepper.Trigger>Account</Stepper.Trigger>
    </Stepper.Item>
    <Stepper.Item value="extras">
      <Stepper.Trigger>Extras</Stepper.Trigger>
    </Stepper.Item>
  </Stepper.List>
  <Stepper.Panel value="account">…</Stepper.Panel>
  <Stepper.Panel value="extras">…</Stepper.Panel>
  <Stepper.Previous>Back</Stepper.Previous>
  <Stepper.Skip>Skip</Stepper.Skip>
  <Stepper.Next>Next</Stepper.Next>
</Stepper.Root>;
```

`useStepperFormGroup` binds a TanStack Form `FormGroup` named after its step, and `createStepperFormFinish` submits the whole form and returns to the first failing step. TanStack Form is read structurally, not depended on.

## Session

Import `SessionView`, `SessionItem`, `Capabilities` and `ComposerAction` as types. Use `sessionMessage(options, prompt)` or `sessionControl(options, control)` with `{ view, capabilities }`. Both return a command action or null when unavailable. The host owns replay and delivery.

## Streaming Response

Import `SessionView` and `SessionItem` from `@erbium-ui/react/session`. The host supplies snapshots to the styled [Streaming Response](/docs/blocks/streaming-response).

```tsx
import {
  isResponseBusy,
  isResponsePending,
  isRemoteUrl,
} from "@erbium-ui/react/streaming-response";

const busy = isResponseBusy(view);
const pending = isResponsePending(view, row);
```

## Tag Creation

Tags typed into a multiple Base UI combobox. `useTagCreation` returns props for the combobox root and its input: a delimiter or Enter turns the typed text into a tag, a pasted list adds one tag per item, and each candidate is normalized and checked for duplicates, `max` and `validate` first. Enter picks a highlighted suggestion instead. The combobox keeps the chips, their keyboard, suggestions and the form value; `announcement` holds what changed for a polite live region.

```tsx
import { useTagCreation } from "@erbium-ui/react/tag-creation";

const tags = useTagCreation({ delimiters: [",", " "], max: 5 });

<Combobox.Root multiple {...tags.rootProps}>
  <Combobox.Chips>
    {tags.value.map((tag) => (
      <Combobox.Chip key={tag}>{tag}</Combobox.Chip>
    ))}
    <Combobox.Input aria-label="Tags" {...tags.inputProps} />
  </Combobox.Chips>
</Combobox.Root>;
```

## Truncate

Text that CSS cuts off, with an ellipsis, a line clamp or a mask. `Truncate.Root` renders the whole text and sets `data-truncated` while CSS hides some of it, so a fade or a tooltip shows only then. It measures after every render, and one shared ResizeObserver measures every instance again when its box resizes or a web font loads.

```tsx
import { Truncate } from "@erbium-ui/react/truncate";

<Truncate.Root className="label">{project.name}</Truncate.Root>;
```

```css
.label {
  display: block;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
```

`splitMiddle` from the core splits a file name for a middle ellipsis: truncate the start and keep the end, such as `final.pdf`, whole.

## Video Player

A player on [Video.js 10](https://videojs.org): `Root` creates it and adds `chapters` and `markers` from data, `Hotkeys` registers its shortcuts with TanStack Hotkeys, and `Gestures` binds taps. The other parts are Video.js's own. Install `@videojs/react` and `@tanstack/react-hotkeys` with it; HLS streams use `HlsVideo` from `@erbium-ui/react/video-player/hls`.

```tsx
import { VideoPlayer } from "@erbium-ui/react/video-player";

<VideoPlayer.Root chapters={[{ startTime: 0, title: "Intro" }]}>
  <VideoPlayer.Container>
    <VideoPlayer.Video src="/video.mp4" />
    <VideoPlayer.PlayButton />
    <VideoPlayer.Hotkeys />
  </VideoPlayer.Container>
</VideoPlayer.Root>;
```

## License

MIT

## Table of Contents

A source supplies the entries: `useEntriesSource` for entries you have, `useHeadingsSource` for headings on the page or in a streamed reply, and `useEditorHeadingsSource` from `@erbium-ui/react/editor` for a Tiptap document. Pass it to `TableOfContents.Root`, then compose `Nav`, `Title`, `List`, `Item`, and `Link` or `Trigger` to track the current section and go to any other. `useTableOfContentsOverlay` closes a popover or drawer before the jump.

## Releasing to npm

The registry asks for the version in `packages/react/package.json`, and every push to `main` deploys it. Publish before you push.

1. Raise the version in the commit that starts the release. Breaking changes also need upgrade notes in `packages/content/changelog/<version>.md`.
2. Run `vp run release`. It tests, packs, and publishes each package whose version npm does not have, including `@erbium-ui/cli`.
3. Push. The deploy waits up to five minutes for npm to serve the version, and stops if a package has user-facing changes npm does not have.

`vp run release:check` runs the same check locally. If your npm session has expired, sign in from outside the Bun workspace.

```sh
(cd /tmp && npm login --registry https://registry.npmjs.org/)
```

Use `vp run react:pack` to build a tarball in the root `dist/` directory, or `vp run react:publish:dry` to preview the package contents.

## Chart

Import `Chart`, `useChartSeries` and `chartNumberFormat` from `@erbium-ui/react/chart`. Use `Chart.Frame` for a named plot with an empty state and `Chart.Legend` for keyboard-accessible series toggles. See [Chart](https://ui.erbium.app/docs/react/chart).
