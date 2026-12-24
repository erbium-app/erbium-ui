---
title: "Introduction"
description: "Erbium UI components for React Native apps built with Expo."
---

Erbium UI for React Native has the components of Erbium UI for the web, built for touch. Names, parts and props match wherever the platforms allow, so what you know from one carries over to the other.

- **Styled components** are source files that you install into your app and own. They use [Uniwind](https://uniwind.dev), which brings Tailwind CSS v4 classes to React Native. Start with [Installation](/docs/native/installation).
- **Unstyled primitives** come from npm as [`@erbium-ui/react-native`](/docs/native/primitives). They hold the state, touch handling and accessibility, and leave the design to you.

You do not need a web project, or `@erbium-ui/react`, to use either.

## What differs from the web

- Presses use `onPress`. There are no hover styles and no keyboard shortcuts.
- Text does not inherit styles in React Native. A component passes its text classes on to plain strings inside it. For text you wrap in views of your own, use [Text](/docs/native/components/text).
- Overlays render in a layer at the root of the app, so the app needs one [`PortalProvider`](/docs/native/primitives/portal).
- Weights are font families: write `font-sans-medium` where the web has `font-medium`.
- Small controls keep their size and take touches from an area of at least 44 points.

Each page describes what else changes for its component. A page that exists for both platforms links to the other one.

## What is not here yet

Blocks, charts, the editor, code and diff views, the data table and the file tree are for the web only.
