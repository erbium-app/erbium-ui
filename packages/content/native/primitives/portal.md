---
title: "Portal"
description: "The layer at the root of the app that overlays render in."
---

Every overlay primitive needs it. It decides which overlay is on top, which one the back button closes and which one screen readers can reach. An overlay renders beside the app, so contexts from the screen do not reach it unless they are in `contexts`.

A native modal screen covers the root of the app. Put a second provider inside it, or on iOS pass `FullWindowOverlay` from `react-native-screens` as `overlay`.

## Anatomy

```tsx
import { PortalProvider } from "@erbium-ui/react-native/portal";

<PortalProvider insets={useSafeAreaInsets()}>
  <App />
</PortalProvider>;
```
