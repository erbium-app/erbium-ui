---
title: "Autoplay"
story: Autoplay
---

Add `CarouselAutoplay` to advance the slides on a timer. It renders the pause and play button that moving content needs, waits while the carousel is hovered or focused, and stops when someone navigates. Under reduced motion it starts paused, and if someone presses play, slides change without animating. Without `loop` it stops on the last slide; combine it with `loop` so the carousel keeps going. Pair it with `CarouselIndicator` and the current dot fills over `delay`, so readers can see when the next slide comes in; the fill holds while autoplay waits and turns solid once it stops.

```tsx
<Carousel aria-label="Highlights" loop>
  <CarouselSlides>...</CarouselSlides>
  <CarouselAutoplay delay={2000} />
  <CarouselIndicator />
</Carousel>
```

To own whether it plays, pass `playing` and `onPlayingChange`, or `defaultPlaying` to choose the start. `onPlayingChange(playing, details)` reports `details.reason`: `toggle` for the button, `navigation` when someone moves the carousel or a carousel without `loop` reaches its end, and `imperative` for `actions.play()` and `actions.pause()`. Call `details.cancel()` on a `navigation` stop to keep playing after someone swipes.

```tsx
<CarouselAutoplay
  onPlayingChange={(playing, details) => {
    if (!playing && details.reason === "navigation") {
      details.cancel();
    }
  }}
/>
```
