---
title: "Carousel"
description: "Headless carousel with change reasons, cancelable moves, keyboard and RTL support, and autoplay."
---

Slides that move by drag, buttons, keys, indicators and autoplay. The parts hold the position, report what moved it, follow the reading direction in both orientations, and name the carousel and its slides for assistive technology. [Embla Carousel](https://www.embla-carousel.com/) does the scrolling, but none of its API is part of the primitive.

Use [styled Carousel](/docs/components/carousel) for Erbium's controls, dots, counter and slide spacing.

**Import:** `@erbium-ui/react/carousel`

## Anatomy

```tsx
import { Carousel, useCarousel } from "@erbium-ui/react/carousel";

const Dots = () => {
  const { state } = useCarousel();

  return Array.from({ length: state.count }, (_, index) => (
    <Carousel.Indicator
      key={index}
      index={index}
      aria-label={`Go to slide ${index + 1}`}
    />
  ));
};

<Carousel.Root aria-label="Featured products" loop>
  <Carousel.Viewport>
    <Carousel.Track className="track">
      <Carousel.Slide className="slide">…</Carousel.Slide>
      <Carousel.Slide className="slide">…</Carousel.Slide>
    </Carousel.Track>
  </Carousel.Viewport>
  <Carousel.Previous aria-label="Previous slide">‹</Carousel.Previous>
  <Carousel.Next aria-label="Next slide">›</Carousel.Next>
  <Dots />
  <Carousel.Autoplay aria-label="Play or pause slides" />
</Carousel.Root>;
```

```css
.track {
  display: flex;
}

.slide {
  flex: 0 0 100%;
  min-width: 0;
}
```

Lay the track out with flex, in the direction of the orientation, and size slides with `flex-basis`. A vertical carousel needs a height on the viewport.

## API

Every part takes `render` and `className` like other parts. Controls ship without text, so give each an accessible name.

### Root

Renders a `<section>` with `aria-roledescription="carousel"`. Name it with `aria-label`.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` |  | Zero-based selected position. Controlled. |
| `defaultValue` | `number` | `0` | Initial position when uncontrolled. |
| `onValueChange` | `(value, details) => void` |  | Called when the position changes. |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` | Scroll axis. |
| `align` | `"start" \| "center" \| "end"` | `"start"` | Where slides rest inside the viewport. |
| `loop` | `boolean` | `false` | Wraps from the last position to the first and back. |
| `dragFree` | `boolean` | `false` | Lets a swipe glide freely instead of settling on a slide. |
| `slidesToScroll` | `number \| "auto"` | `1` | Slides moved per step. `auto` moves by however many fit. |
| `dir` | `"ltr" \| "rtl"` | inherited | Reading direction. Read from the page after mount when omitted, so pass it when rendering on a server. |
| `getSlideLabel` | `(index, count) => string` | `"1 of 5"` | Names each slide that has no `aria-label`. |
| `getAnnouncement` | `(value, count) => string` | `"Slide 2 of 5"` | The status announced after a move that autoplay did not make. |

`details.reason` is `button`, `drag`, `focus`, `indicator`, `keyboard`, `autoplay` or `imperative`. `details.cancel()` keeps the current position: a canceled drag springs back, and a move Erbium starts never happens. A move that brings a focused slide into view always happens, so the focused element stays visible.

A controlled `value` is enforced. If the owner leaves it unchanged, the carousel returns to it. A new `value` animates while the carousel is on screen and uncovered, and jumps otherwise, as when a lightbox shares its value.

Arrow keys move between positions: across, they follow the reading direction; down a vertical carousel, they run top to bottom. Home and End go to the ends. Keys with modifiers, keys in text fields, and keys whose `keydown` a nested widget already prevented are left alone.

| Attribute | Present when |
| --- | --- |
| `data-orientation` | Always: `horizontal` or `vertical`. |
| `data-playing` | Autoplay is running. |
| `data-held` | Autoplay waits for the pointer or focus to leave, or the page to show. |

The root renders a hidden `<output>` that announces the new position after each move autoplay did not make.

### Viewport

Renders a `<div>` with `overflow: hidden` that clips the track.

### Track

Renders the `<div>` the engine moves. `Previous`, `Next` and `Indicator` point `aria-controls` at it.

### Slide

Renders a `<div>` with `role="group"` and `aria-roledescription="slide"`. A slide without an `aria-label` gets one from `getSlideLabel`. `data-in-view` marks the slides in view.

### Previous and Next

Render a `<button>` that moves one step. Disabled, with `data-disabled`, when there is nowhere to go. Calling `preventDefault()` in `onClick` stops the move.

### Indicator

Renders a `<button>` for the position `index`. The selected one has `aria-current="true"` and `data-current`.

### Autoplay

Renders the `<button>` that starts and stops autoplay, so a carousel that plays always has a way to stop. Mounting it turns autoplay on.

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `delay` | `number` | `4000` | Time on each slide, in milliseconds. |
| `playing` | `boolean` |  | Whether autoplay runs. Controlled. |
| `defaultPlaying` | `boolean` | plays after mount | Starts paused under reduced motion when omitted. |
| `onPlayingChange` | `(playing, details) => void` |  | Called when autoplay starts or stops. |

`details.reason` is `toggle` for the button, `navigation` when someone moves the carousel or a carousel without `loop` reaches its end, and `imperative` for `actions.play()` and `actions.pause()`. Calling `details.cancel()` on a `navigation` stop keeps it playing.

Autoplay waits while the pointer or focus is inside the carousel, other than focus on its own button, and while the page is hidden. Under reduced motion it starts paused, and moves it makes skip the animation. `data-playing` and `data-held` mirror its state.

### Hooks

`useCarousel()` returns `{ state, actions }` inside a `Carousel.Root`. `state` holds `value`, `count`, `canPrevious`, `canNext`, `orientation`, `direction`, `playing` and `held`. `count` is 0 until the engine starts on the client. `actions` holds `goTo(index, reason?)`, `previous(reason?)`, `next(reason?)`, `play()` and `pause()`.

`useCarouselProgress()` returns autoplay progress on the current slide, from 0 to 1, as `{ get, subscribe }`. It changes every frame without re-rendering, so write it to a style or an animation value from `subscribe`.

## Server-safe helpers

`@erbium-ui/react/carousel` exports server-safe helpers for navigation and autoplay, including `getCarouselKeyAction`, `getCarouselTarget`, `getAutoplayTarget`, `clampCarouselValue`, `advanceAutoplayProgress`, `isUserReason`, and the default wording in `getDefaultSlideLabel` and `getDefaultAnnouncement`.
