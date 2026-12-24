---
title: "Icon"
description: "Draws an icon from the Erbium set or your own folder."
---

An icon takes the color of the text around it and the size of the control it is in. Screen readers skip it unless it has an `aria-label`.

To add icons, put SVG files in `src/icons`. The file name is the icon’s name, and one that Erbium already uses replaces it. This needs `withErbiumIcons` in `metro.config.js`, which [Installation](/docs/native/installation#set-up-metro) adds.
