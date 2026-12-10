---
title: "Carousel"
description: "Browse a sequence of slides."
---

## Usage

The carousel supports swipe, keyboard, and button navigation, several slides per view, both orientations, looping, and autoplay. Its behavior comes from the [unstyled Carousel](/docs/react/carousel) in `@erbium-ui/react`. Embla Carousel runs the scrolling underneath, but none of its API is part of the component: consumers work only with the props and parts below.

**Import:** `@erbium/ui/components/carousel`

```tsx
import {
  Carousel,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselSlides,
} from "@erbium/ui/components/carousel";
```

```tsx
<Carousel aria-label="Featured products">
  <CarouselSlides>
    <CarouselSlide>...</CarouselSlide>
    <CarouselSlide>...</CarouselSlide>
    <CarouselSlide>...</CarouselSlide>
  </CarouselSlides>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>
```

## Composition

Use the following composition to build a `Carousel`:

```text
Carousel
├── CarouselSlides
│   ├── CarouselSlide
│   └── CarouselSlide
├── CarouselPrevious
├── CarouselNext
├── CarouselIndicator
├── CarouselCounter
└── CarouselAutoplay
```

Only `CarouselSlides` and its slides are required. The controls read the carousel's state from context, so place them anywhere inside `Carousel`.

## Props

`Carousel` takes the selected position and the scrolling behavior. It renders a `section`, so it also accepts that element's props.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Zero-based selected position. Controlled. |
| `defaultValue` | `number` | `0` | Initial position when uncontrolled. |
| `onValueChange` | `(value, details) => void` |  | Called when the position changes. `details.reason` says what caused it, and `details.cancel()` keeps the current position. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Scroll axis. Vertical carousels need a height on `CarouselSlides`. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Where slides rest inside the viewport. |
| `loop` | `boolean` | `false` | Wraps from the last slide to the first and back. |
| `dragFree` | `boolean` | `false` | Lets a swipe glide freely instead of settling on a slide. |
| `slidesToScroll` | `number \| "auto"` | `1` | Slides moved per step. `auto` moves by however many fit in the view. |
| `dir` | `"ltr" \| "rtl"` | inherited | Reading direction. Arrow keys and swipes follow it. |
| `getSlideLabel` | `(index, count) => string` | `"1 of 5"` | Names each slide that has no `aria-label`. |
| `getAnnouncement` | `(value, count) => string` | `"Slide 2 of 5"` | The status announced after a move. |

`details.reason` is one of `button`, `drag`, `focus`, `indicator`, `keyboard`, `autoplay`, or `imperative`. A canceled drag springs back. A move that brings a focused slide into view always happens, so the focused element stays visible.

When several slides share the view, a position can hold more than one slide. `value`, `CarouselIndicator`, and `CarouselCounter` count positions, not slides. `CarouselIndicator` shows seven dots at a time, following the current position; change it with `maxVisible`.

## Styling

- Size slides with `basis-*` utilities on `CarouselSlide`. The default fills the viewport.
- Set the space between slides with the `--carousel-gap` custom property on `Carousel`. The default is `--spacing(4)`.
- Put a `Card` or another `surface-panel` element straight inside each slide. The viewport leaves room past its edges for surface rims and shadows, so slides need no extra padding to keep them visible.
- Slides in view carry `data-in-view`. The root carries `data-orientation`, `data-playing` while autoplay runs, and `data-held` while autoplay waits.

## Custom controls

`useCarousel()` returns `{ state, actions }` inside a `Carousel`. `state` holds `value`, `count`, `canPrevious`, `canNext`, `orientation`, `direction`, `playing`, and `held`. `actions` holds `goTo(index)`, `previous()`, `next()`, `play()`, and `pause()`.

## Accessibility

Give `Carousel` an `aria-label` that names its content; the component already announces itself as a carousel. Each slide is a group labelled with its position, such as "2 of 5", unless you pass your own `aria-label`. Arrow keys move between positions while focus is inside the carousel, and Home and End jump to the first and last. Text fields keep these keys, and chords such as Alt and Left stay with the browser. A widget inside the carousel that handles arrow keys, such as a radio group or tabs, keeps them: the carousel ignores keys whose `keydown` was already prevented. After each move that autoplay did not make, a hidden status announces the new position, such as "Slide 2 of 5". Autoplay waits while the carousel is hovered or focused, stops when someone navigates, and starts paused when the system asks for reduced motion. While it plays, the current indicator dot fills with the time left on the slide.
