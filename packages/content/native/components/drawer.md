---
title: "Drawer"
description: "A panel that rises from the bottom of the screen and is swiped away."
---

A drawer is as tall as what it holds, up to the status bar. `DrawerContent` scrolls when there is more; a swipe down from the start of the list moves the drawer. A press outside, a swipe, the Android back button and the screen reader escape gesture close it. The keyboard pushes it up.

`snapPoints` are the heights it rests at, from the lowest up. A number up to `1` is a share of the screen, a larger one is points, and `"60%"` works too. Follow the height with `snapPoint` and `onSnapPointChange`.

There is no separate sheet component: on a phone both rise from the bottom.

The gesture is native code from [`@swmansion/react-native-bottom-sheet`](https://docs.swmansion.com/react-native-bottom-sheet/), which needs React Native 0.82 or later. Expo Go does not contain it, so use a [development build](https://docs.expo.dev/develop/development-builds/introduction/) and rebuild it after you add the drawer.

The content renders beside your app, so it does not see React contexts from the component that opened it. Pass those in `contexts`.
