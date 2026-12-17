---
title: "Matrix"
description: "A grid of dots with a motion for every kind of wait."
---

`Matrix` is a small loader that can tell one kind of work from another. Motions are named by how they look, so you decide what each one means in your app.

**Import:** `@erbium/ui/blocks/matrix`

## Usage

```tsx
import { Matrix } from "@erbium/ui/blocks/matrix";

<Matrix motion="scan" />;
```

| Prop       | Values                                      | Default  |
| ---------- | ------------------------------------------- | -------- |
| `motion`   | A built-in name, or your own `MatrixMotion` | `"wave"` |
| `playback` | `"loop"`, `"once"`, `"stopped"`             | `"loop"` |

Other props, `className`, `style` and `ref` go to the `svg`.

When a wait has only one state, use a [Spinner](/docs/components/spinner). When you know the shape of what is loading, use a [Skeleton](/docs/components/skeleton).

## Motions

| Group | Names |
| --- | --- |
| Whole grid | `wave`, `breathe`, `squeeze`, `split`, `metronome`, `drop`, `stutter` |
| From the center | `pulse`, `bubble`, `bloom`, `knock` |
| Around | `spin`, `radar`, `orbit`, `pinwheel`, `crescent` |
| Along a path | `spiral`, `snake`, `infinity`, `columns` |
| Across | `scan`, `fill`, `stack`, `sweep`, `veil`, `rise`, `fall`, `surge` |

Motions are mirrored in right-to-left layouts.

## Playback

- `loop` repeats until `playback` changes.
- `once` plays one cycle and rests on the motion's still drawing. Use it for a result, such as `bloom` when work is done.
- `stopped` shows the still drawing.

Changing `motion` or `playback` starts from the beginning. Rendering again does not. To play a finished cycle again, change the `key`.

## Color, size and speed

The dots and their glow take the text color, so any motion works in any color. The matrix is 16px, and takes the size of an icon slot it is in, such as a [Sidebar](/docs/components/sidebar) row's. Change it with a size class. Set the length of a cycle with `--matrix-duration`.

```tsx
<Matrix motion="knock" className="size-6 text-warning [--matrix-duration:2s]" />
```

## Show your own states

Keep the meaning in your app: map each state to the props that show it, and pass them on.

```tsx
import { Matrix } from "@erbium/ui/blocks/matrix";
import type { MatrixProps } from "@erbium/ui/blocks/matrix";

const uploadMatrix: Record<UploadState, MatrixProps> = {
  queued: { motion: "drop" },
  uploading: { motion: "rise", className: "text-info" },
  done: { motion: "bloom", playback: "once", className: "text-success" },
  failed: { motion: "stutter", playback: "once", className: "text-error" },
};

<Matrix {...uploadMatrix[upload.state]} />;
```

These pairings are a starting point:

| Surface | State | Motion |
| --- | --- | --- |
| Any | Done, failed | `bloom`, `stutter` |
| Any | Waiting for the reader | `knock` |
| Sync | First load, up to date | `spin`, `pulse` |
| Sync | Receiving, saving | `fall`, `rise` |
| Sync | Queued, offline, retrying | `drop`, `crescent`, `metronome` |
| Sync | Reloading, rolled back | `pinwheel`, `surge` |
| Agent | Waiting for a reply, thinking | `wave`, `spiral` |
| Agent | Tool call starting, receiving input | `bubble`, `fill` |
| Agent | Reading, searching, browsing | `scan`, `radar`, `orbit` |
| Agent | Editing, running a command | `sweep`, `columns` |
| Agent | Planning, delegating, compacting | `stack`, `split`, `squeeze` |

## Your own motion

A motion is plain data. Define it outside render, so the dots aren't drawn again each time.

```tsx
import type { MatrixMotion } from "@erbium/ui/blocks/matrix";

const ripple: MatrixMotion = {
  effect: "swell",
  duration: 1600,
  order: [
    [4, 3, 2, 3, 4],
    [3, 2, 1, 2, 3],
    [2, 1, 0, 1, 2],
    [3, 2, 1, 2, 3],
    [4, 3, 2, 3, 4],
  ],
  turns: 10,
  dots: [".....", "..x..", ".xxx.", "..x..", "....."],
};

<Matrix motion={ripple} />;
```

| Field | Meaning |
| --- | --- |
| `effect` | How a dot moves when its turn comes. |
| `duration` | The length of one cycle, in milliseconds. |
| `order` | Each dot's turn, from 0. Dots with the same number move together. Without it, they all do. |
| `turns` | Turns in one cycle. By default one more than the last turn, which loops without a gap. More leave a rest at the end. |
| `dots` | The still drawing. `x` is lit, `.` is dim, and `o` is a steady dot that only breathes while the others move. |

To change a built-in motion, start from `matrixMotions`:

```tsx
const slowRadar = { ...matrixMotions.radar, duration: 3600 };
```

### Effects

The built-in effects are `bloom`, `bob`, `breathe`, `comet`, `crescent`, `drop`, `fade`, `gather`, `knock`, `lap`, `pass`, `scatter`, `stack`, `stutter`, `swell` and `trail`. For your own, write keyframes with a dashed name and pass it as the `effect`. `--matrix-x` and `--matrix-y` hold the dot's place from the center, from -2 to 2, and `1px` is the distance between two dots.

```css
@keyframes --hop {
  50% {
    opacity: 1;
    transform: translateY(-0.5px);
  }
}
```

## Performance

CSS alone animates the dots, on `opacity` and `transform`, so nothing renders while the matrix moves, and React skips the dots when a parent renders again.

Each matrix has 25 animated dots. In a long list, show one only on the rows that are at work, and use `once` for results so they come to rest.

## Accessibility

The matrix is decorative and hidden from assistive technology, so say the state in text beside it. Where there is no such text, name it with `aria-label`. With reduced motion it shows the still drawing.
