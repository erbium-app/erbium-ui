# @erbium-ui/react

Unstyled, accessible React primitives for components that hold real behavior: carousels, cascading selects, filter builders, inline editing, pagination, QR codes, relative times, segmented controls, selection popovers, sliders, multi-step flows, streamed replies, typed tags, truncated text and video players. Each primitive is a set of parts in the style of [Base UI](https://base-ui.com): you render the parts, style them with `className`, and read their state from `data-*` attributes.

Erbium UI's styled components are built on these primitives. Use this package directly when you want the behavior with your own design.

## Install

```sh
npm install @erbium-ui/react @base-ui/react
```

React 19 and `@base-ui/react` 1.9 or later are peer dependencies. Video Player also needs `@videojs/react` 10.7 and `@tanstack/react-hotkeys`, optional peers you install only if you use it.

## Entry points

| Import | Contents | Runs on |
| --- | --- | --- |
| `@erbium-ui/react/carousel` | `Carousel` parts, hooks, and the core | Client |
| `@erbium-ui/react/carousel/core` | Keys, targets and autoplay timing | Server or client |
| `@erbium-ui/react/cascader` | `Cascader` parts | Client |
| `@erbium-ui/react/filters` | Filters parts, adapters and utilities | Utilities on server or client. Parts and hooks on client. |
| `@erbium-ui/react/editable` | `Editable` parts | Client |
| `@erbium-ui/react/editor` | Editor parts, commands, and instance hook | Client |
| `@erbium-ui/react/editor/presets/block` | Block editor extension preset | Client |
| `@erbium-ui/react/pagination` | `Pagination` parts, `usePagination`, and the core | Client |
| `@erbium-ui/react/pagination/core` | `getPagination` page layout | Server or client |
| `@erbium-ui/react/qr-code` | `QRCode` parts, `useQRCode`, and the core | Client |
| `@erbium-ui/react/qr-code/core` | QR encoding and SVG paths | Server or client |
| `@erbium-ui/react/reduced-motion` | `useReducedMotion` and `prefersReducedMotion` | Client |
| `@erbium-ui/react/reduced-motion/core` | Motion query and preference snapshot | Server or client |
| `@erbium-ui/react/relative-time` | `RelativeTime` parts, hooks, and the core | Client |
| `@erbium-ui/react/relative-time/core` | Relative and exact time wording | Server or client |
| `@erbium-ui/react/segmented-control` | `SegmentedControl.Indicator` and the core | Client |
| `@erbium-ui/react/segmented-control/core` | Measuring math for the indicator | Server or client |
| `@erbium-ui/react/selection-popover` | `SelectionPopover` parts, the DOM selection source, and the core | Client |
| `@erbium-ui/react/selection-popover/core` | Selection rectangles and anchors | Server or client |
| `@erbium-ui/react/slider` | `Slider` parts, `useSlider`, and the core | Client |
| `@erbium-ui/react/slider/core` | Scales, steps and marks | Server or client |
| `@erbium-ui/react/stepper` | `Stepper` parts, hooks, TanStack Form adapter | Client |
| `@erbium-ui/react/stepper/core` | The flow's pure state machine | Server or client |
| `@erbium-ui/react/streaming-response` | The response status and its checks | Client |
| `@erbium-ui/react/streaming-response/core` | Statuses and stream reading | Server or client |
| `@erbium-ui/react/table-of-contents` | `TableOfContents` parts, sources, and hooks | Client |
| `@erbium-ui/react/table-of-contents/core` | Active entry and nesting levels | Server or client |
| `@erbium-ui/react/tag-creation` | `useTagCreation` and the core | Client |
| `@erbium-ui/react/tag-creation/core` | Splitting and checking typed tags | Server or client |
| `@erbium-ui/react/truncate` | `Truncate.Root` and the core | Client |
| `@erbium-ui/react/truncate/core` | Overflow checks and middle splits | Server or client |
| `@erbium-ui/react/video-player` | `VideoPlayer` parts and hooks | Client |
| `@erbium-ui/react/video-player/hls` | `HlsVideo`, the HLS engine | Client |

Client entries start with `"use client"`, so React Server Components frameworks such as the Next.js App Router can render their parts from a server component. Entries marked server or client are plain functions and import nothing from React.

## Editor

Compose a Tiptap editing surface with `Editor`, `EditorToolbar`, `EditorSelectionPopover`, `EditorLink`, `EditorSlashMenu`, and `EditorBlockMenu`, each named with Base UI's parts. `EditorSelectionPopover.Root` follows the editor's selection with the [Selection Popover](#selection-popover) parts. Use the block preset for a managed instance or pass an existing editor to Root. Install Tiptap Core, React, PM, Suggestion, and the Drag Handle extensions (including the React Drag Handle) for the editor entry. Install Starter Kit, List, and Highlight for the block preset.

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

Use `useReducedMotion()` from `@erbium-ui/react/reduced-motion` to follow the system setting in a component. For an event handler, call `prefersReducedMotion()` from `@erbium-ui/react/reduced-motion/core` when the action starts. Both return `false` on the server.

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

Open other views with `useSelectionPopover().setView(name)`, and anchor them to `anchors.block` for panels as wide as the selected block. Style a held selection with `::highlight(selection-popover)`. In a Tiptap editor, use `EditorSelectionPopover.Root` from the editor entry.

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

A multi-step flow: steps identified by id, required, optional, disabled or a final review, with guards that check the current step before it is left. The flow is a pure state machine in `stepper/core`; every action resolves to a result with a reason, and only one move runs at a time.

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

## Streaming Response

The status of a reply that streams in, and the checks a view renders it with: `ResponseStatus`, `isResponseBusy`, `isResponseSettled`, `isResponsePending` and `isRemoteUrl`. Reading the stream is your AI client's job, such as TanStack AI's `useChat`.

```tsx
import { isResponseBusy } from "@erbium-ui/react/streaming-response";

const busy = isResponseBusy(status);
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

A player on [Video.js 10](https://videojs.org): `Root` creates it and adds `chapters` and `markers` from data, `Hotkeys` registers its shortcuts with TanStack Hotkeys, and `Gestures` binds taps. The other parts are Video.js's own. Install `@videojs/react@~10.7.0` and `@tanstack/react-hotkeys` with it; HLS streams use `HlsVideo` from `@erbium-ui/react/video-player/hls`.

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
