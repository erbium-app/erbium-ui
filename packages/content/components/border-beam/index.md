---
title: "Border Beam"
description: "Light that travels along the rim of a card, field or button."
---

`BorderBeam` lights the edge of the surface it sits in. The twin sweep marks a moment, such as a saved draft: two trails start at the top and bottom centres and each sweeps half the rim, twice, so the light circles once and comes to rest. The orbit laps one trail round the rim while work is in flight. Both ease out of the start and into the end of each pass.

**Import:** `@erbium/ui/blocks/border-beam`

## Usage

Render it as the last child of a positioned surface. It takes no space, ignores the pointer and is hidden from assistive technology.

```tsx
import { BorderBeam } from "@erbium/ui/blocks/border-beam";

<InputGroup>
  <InputGroupInput aria-label="Message" />
  <BorderBeam effect="orbit" playback={thinking ? "loop" : "stopped"} />
</InputGroup>;
```

| Prop       | Values                          | Default   |
| ---------- | ------------------------------- | --------- |
| `effect`   | `"sweep"`, `"orbit"`            | `"sweep"` |
| `playback` | `"once"`, `"loop"`, `"stopped"` | `"once"`  |

Other props, `className` and `ref` go to the overlay `span`.

## Playback

- `once` plays one run when the beam mounts or leaves `stopped`, then fades to rest. A sweep run is two passes; an orbit run is one lap.
- `loop` repeats until `playback` changes.
- `stopped` fades the light out where it is, then removes the layer so nothing keeps running.

Re-rendering the host never restarts a run. To replay a finished run, change the beam's `key`:

```tsx
<BorderBeam key={saveCount} />
```

The beam only draws. Decide when work counts as slow, show a visible status, and announce changes in your own UI: a [Button](/docs/components/button) with an async action or a status message, for example.

## Placement

The beam fills its host's border box and draws on the 1px shadow rim of Erbium surfaces. It reads the host's border width when a run starts, and inherits the host's radius and corner shape, so squircles, round corners, resizing and RTL follow without setup.

- **Buttons and field wrappers:** put the beam inside. `InputGroup` is already positioned; give a `Button` the `relative` class. A `Button` with an action hides its label while busy, so wrap it in a `relative` element with its radius and place the beam beside it.
- **Clipping surfaces:** [Card](/docs/components/card) uses `overflow: hidden`, which would cut off a rim outside its box. Wrap it in a `relative` element with the same radius and place the beam beside it.
- **Void inputs:** an `Input` cannot hold children. Use an [Input Group](/docs/components/input-group), or wrap the input in a `relative` element with its radius. Inside a `Field`, a wrapper stops the input being a direct child, so pass `shakeOn` for rejected submits.
- **Stacking:** as the last positioned child it paints over the host's face and earlier positioned children. Content with a higher `z-index` stays above it.
- **Other hosts:** a surface without Erbium's shadow rim, such as a plain bordered box, sets `--border-beam-inset` to its negative border width.

The focus and invalid rims stay in place; the beam passes over them.

## Appearance

Set the hue from a theme colour with `border-beam-{color}`. The default is `--ring`, and the glow takes the same hue.

```tsx
<BorderBeam className="border-beam-success" />
```

CSS variables tune the rest:

| Variable                 | Default                                      |
| ------------------------ | -------------------------------------------- |
| `--border-beam-color`    | `var(--ring)`                                |
| `--border-beam-width`    | `1px`                                        |
| `--border-beam-length`   | `11.25rem`, at most half the longer side     |
| `--border-beam-duration` | `2s` per sweep pass, `1.6s` per orbit lap    |
| `--border-beam-inset`    | the host's border plus the 1px rim, outwards |

## Accessibility

The beam carries `aria-hidden` and no role, text or focusable element. With reduced motion, the whole rim lights in place instead: steadily while looping, briefly for one run. Forced colours draw a steady `Highlight` band without glow, and browsers without CSS motion paths fall back to the static rim.
