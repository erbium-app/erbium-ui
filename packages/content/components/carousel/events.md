---
title: "Events"
story: Events
---

`onValueChange` receives the new position and change details. `details.reason` says what moved the carousel: `button`, `drag`, `focus`, `indicator`, `keyboard`, `autoplay`, or `imperative`. Use it for analytics, or to react only to the person's own navigation. Call `details.cancel()` to keep the current position; a canceled drag springs back.

```tsx
<Carousel
  aria-label="Numbers"
  onValueChange={(value, { reason }) => {
    console.log(`Slide ${value + 1} via ${reason}`);
  }}
>
  <CarouselSlides>...</CarouselSlides>
</Carousel>
```
