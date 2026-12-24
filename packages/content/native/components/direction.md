---
title: "Direction"
description: "Sets the reading direction for a part of the app."
---

Use React Native’s `I18nManager` for the whole app, and `DirectionProvider` for a part that reads the other way. It changes how components behave, such as which way a slider fills. It renders no element, so set the `direction` style on the view that holds the content too.
