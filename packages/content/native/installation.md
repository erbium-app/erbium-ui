---
title: "Installation"
description: "Set up Erbium UI in an Expo app and install its components."
---

Erbium copies component source into your app with its CLI. You need an [Expo](https://docs.expo.dev/get-started/create-a-project/) app with TypeScript, React Native 0.81 or later with the New Architecture, and React 19.2 or later. The commands use Bun; each block also offers npm, pnpm and Yarn.

<!-- ::start:steps -->

## Install the packages with native code

Let Expo choose the versions that fit your SDK:

```sh
bunx expo install react-native-reanimated react-native-worklets react-native-svg react-native-safe-area-context expo-font
```

[Drawer](/docs/native/components/drawer) and the pickers that open in it also need a bottom sheet and React Native 0.82 or later:

```sh
bunx expo install @swmansion/react-native-bottom-sheet
```

Expo Go does not contain that package, so an app with a drawer has to run as a [development build](https://docs.expo.dev/develop/development-builds/introduction/). Rebuild a development build after this step.

## Configure the CLI

```sh
bun add -d @erbium-ui/cli
bunx erbium init --native
```

`init --native` writes a `components.json` if there is none, and saves the React Native registry in `erbium.config.json`. It puts components under the `@/` alias, so `tsconfig.json` needs it:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": { "@/*": ["./src/*"] }
  }
}
```

Expo resolves this alias in Metro too.

## Install the styles and a component

```sh
bunx erbium add styles button toast
```

This adds the theme to `src/styles/`, the components to `src/components/ui/`, their helpers to `src/lib/`, and the npm packages they use.

The CLI never replaces a file it did not install. Expo’s default template has a `src/components/ui/collapsible.tsx` of its own, so move or delete that file before you add a component that uses Collapsible.

## Set up Metro

Create `metro.config.js`, or add the two wrappers to the one you have:

```js
const { withErbiumIcons } = require("@erbium-ui/icons/metro");
const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

module.exports = withUniwindConfig(
  withErbiumIcons(getDefaultConfig(__dirname)),
  {
    cssEntryFile: "./src/styles/globals.css",
    dtsFile: "./src/uniwind.d.ts",
  }
);
```

Keep `withUniwindConfig` on the outside. Restart Metro with `bunx expo start --clear` after you change this file.

## Wrap your app

Load the fonts and styles, and add the providers, in the root layout. With Expo Router that is `src/app/_layout.tsx`:

```tsx
import "@/styles/globals.css";
import { fonts } from "@erbium-ui/fonts/native";
import { PortalProvider } from "@erbium-ui/react-native/portal";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { Toaster } from "@/components/ui/toast";

const App = () => (
  <PortalProvider insets={useSafeAreaInsets()}>
    <Stack />
    <Toaster />
  </PortalProvider>
);

export default function Layout() {
  const [loaded, error] = useFonts(fonts);

  return loaded || error ? (
    <SafeAreaProvider>
      <App />
    </SafeAreaProvider>
  ) : null;
}
```

Dialogs, menus, selects, popovers and toasts render in the `PortalProvider`. The insets keep them clear of the notch and the home indicator.

## Use a component

```tsx
import { Button } from "@/components/ui/button";

export default function Home() {
  return <Button onPress={() => {}}>Save</Button>;
}
```

<!-- ::end:steps -->

## Updates

The CLI remembers what it installed, so you can edit the source and still take updates:

```sh
bunx erbium changes
bunx erbium update
bunx erbium check
```

`update` merges the new source with your edits. Commit `.erbium/` with your code. The [CLI guide](/docs/cli#review-and-merge-updates) explains how merging and conflicts work; it is the same for both platforms.

## A monorepo with a web app

Give each app its own `components.json` and its own registry. The web app keeps the setup from the [web guide](/docs/installation), and the native app uses `erbium init --native`. Run the CLI in the app it is for, or pass `--cwd`.

## Without Expo

The components need nothing from Expo itself, but this guide has only been written for it. In a bare React Native app, resolve the `@/` alias with a Babel plugin, since Metro does not read `tsconfig.json`, and link the font files of `@erbium-ui/fonts/native` as assets.
