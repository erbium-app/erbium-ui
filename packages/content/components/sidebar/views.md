---
title: "Views"
description: "Swap the panel to a settings view with a row back to the app."
story: Views
---

`SidebarViews` shows the `SidebarView` whose `value` matches its own. A view later in the order slides in from the inline end and an earlier one from the start, without motion when reduced motion is set. Hidden views stay mounted, so they keep their scroll position and open sections.

In an app, derive `value` from the route and give `SidebarBack` a `to`, so the settings pages show the settings view and the back row returns to the app.
