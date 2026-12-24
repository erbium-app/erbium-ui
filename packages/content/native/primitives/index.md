---
title: "@erbium-ui/react-native"
description: "Unstyled React Native primitives with state, touch handling and accessibility."
---

`@erbium-ui/react-native` is the behavior behind the [styled components](/docs/native): open and selected state, gestures, positions, the back button, focus and what screen readers hear. Use it to build your own design. It has no styles and needs only `react` 19.2 and `react-native` 0.81, or later.

## Installation

```sh
bun add @erbium-ui/react-native
```

Overlays need one [`PortalProvider`](/docs/native/primitives/portal) at the root of the app. The other primitives work without setup.

Import each primitive from its own path:

```tsx
import { Checkbox } from "@erbium-ui/react-native/checkbox";
```

## Style the state

Every part takes the props of the React Native element it renders, and two ways to follow its state:

- `className` can be a function that receives the state, such as `({ checked }) => …`.
- State is also set as `data-*` attributes. With Uniwind, write `data-checked:bg-primary`.

## Render another element

`render` replaces the element of a part and merges the props:

```tsx
<Dialog.Trigger render={<MyButton />}>Open</Dialog.Trigger>
```

The element has to pass on the props and the `ref` it receives.

## Controlled or not

State works as it does in Base UI. Pass `open`, `value` or `checked` to hold it yourself, or `defaultOpen`, `defaultValue` or `defaultChecked` to leave it to the primitive. The change handler gets the new value and `details`, with the `reason` for the change and `details.cancel()` to refuse it.
