---
title: "Dialog"
description: "A modal window for focused tasks."
---

`DialogPanel` is the window and `DialogContent` its body, which scrolls when the dialog is taller than the screen. The dialog moves out of the way of the keyboard. A press outside, the Android back button and the screen reader escape gesture close it.

The content renders beside your app, so it does not see React contexts from the component that opened it. Pass those in `contexts`. A dialog inside a native modal screen needs a second [`PortalProvider`](/docs/native/primitives/portal) in that screen.
