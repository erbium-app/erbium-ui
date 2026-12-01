---
title: "Controlled"
story: Api
---

Pass `value` and `onValueChange` to control the position from your own state. Any control can then move the carousel, and the carousel reports swipes and key presses back through `onValueChange`. If you leave `value` unchanged, the carousel stays on it, and a swipe springs back. `CarouselIndicator` and `CarouselCounter` follow the position without extra wiring. A new `value` animates only while the carousel is on screen and uncovered; otherwise the carousel jumps straight to it.

```tsx
const [value, setValue] = React.useState(0);

<Carousel aria-label="Workflow" value={value} onValueChange={setValue}>
  <CarouselSlides>...</CarouselSlides>
  <CarouselIndicator />
  <CarouselCounter />
</Carousel>;
```

To build a control inside the carousel, read `useCarousel()`:

```tsx
const JumpToEnd = () => {
  const { state, actions } = useCarousel();

  return <Button onClick={() => actions.goTo(state.count - 1)}>Last</Button>;
};
```
