---
title: "Drawer"
description: "The state of a panel that is swiped away, for a sheet of your choice."
---

The primitive knows whether the drawer is open and at which snap point it rests, and handles the back button, the keyboard, focus and screen readers. It draws no sheet and has no gesture. A component inside `Viewport` does that, with a library such as [`@swmansion/react-native-bottom-sheet`](https://docs.swmansion.com/react-native-bottom-sheet/).

Use the styled [Drawer](/docs/native/components/drawer) for Erbium’s design.

## Anatomy

```tsx
import { Drawer } from "@erbium-ui/react-native/drawer";

<Drawer.Root>
  <Drawer.Trigger />
  <Drawer.Portal>
    <Drawer.Backdrop />
    <Drawer.Viewport>
      <Drawer.Popup>
        <Drawer.Title />
        <Drawer.Description />
        <Drawer.Close />
      </Drawer.Popup>
    </Drawer.Viewport>
  </Drawer.Portal>
</Drawer.Root>;
```

## Connect a sheet

`useDrawerSheet` returns the heights in `detents`, closed first, and the `index` to be at. Report a swipe with `onIndexChange` and the end of a movement with `onSettle`: a closed drawer stays mounted until then, so it can animate out.

```tsx
import { Drawer, useDrawerSheet } from "@erbium-ui/react-native/drawer";
import { BottomSheet } from "@swmansion/react-native-bottom-sheet";
import type { ReactNode } from "react";

const Sheet = ({ children }: { children: ReactNode }) => (
  <BottomSheet {...useDrawerSheet()}>
    <Drawer.Popup>{children}</Drawer.Popup>
  </BottomSheet>
);
```

`useDrawerBottomInset` is the room to leave below the content for the home indicator. It is `0` while the keyboard is open.
