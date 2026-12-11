---
title: "Use Autoplay Progress"
description: "Time each item in a sequence and show how long is left."
---

## Usage

`useAutoplayProgress` fills from 0 to 1 over `duration`, then asks for the next item. Use it when content advances on its own and you draw the progress yourself.

**Import:** `@erbium/ui/hooks/use-autoplay-progress`

```tsx
import { useAutoplayProgress } from "@erbium/ui/hooks/use-autoplay-progress";
import { motion } from "motion/react";

const [index, setIndex] = useState(0);

const progress = useAutoplayProgress({
  value: index,
  count: slides.length,
  duration: 5000,
  playing: true,
  onAdvance: setIndex,
});

<motion.div style={{ scaleX: progress }} />;
```

For dots or a row of steps, use [Step Indicator](/docs/blocks/step-indicator) with `autoplay`, which is built on this hook. A [Carousel](/docs/components/carousel) has its own autoplay.

## Progress

The hook returns a [motion value](https://motion.dev/docs/react-motion-value). It changes every frame without rendering the component again, so give it to the `style` of a `motion` element rather than reading it while rendering.

To drive a motion value you already have, pass it as `progress`.

## Options

- `value` is the index of the current item. The clock restarts whenever it changes, whoever changed it.
- `count` is the number of items. With fewer than two, the clock never advances.
- `duration` is the time on each item, in milliseconds.
- `playing` runs the clock. While it is `false`, progress stays at 1, a solid fill.
- `held` stops the clock where it is, and it continues from there. Use it while the pointer or focus is on the content.
- `loop` returns to the first item after the last. Defaults to `true`.
- `onAdvance` is called with the next index when an item's time is up. The latest function is used, so it does not need to be memoized.

## Accessibility

Give readers a button that pauses, since content that moves on its own must have a way to stop it. Hold the clock on hover and focus too, so nothing changes while someone is reading or using it.

Under reduced motion the clock never runs and progress stays at 1. Make sure every item can still be reached by hand.
