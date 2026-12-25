# React Native

- `packages/react-native` holds the headless primitives, `packages/ui-native` the styled Uniwind components and their registry, and `apps/native` the showcase app. Read `todo/31-react-native.md` first: it has the decisions, the differences from the web and what is left. Update it in the commit that changes them.
- Match the web component's names, parts and props. Use `onPress` for `onClick`, and leave out hover, hotkeys and cursors.
- Build primitives on `Part` in `src/internal`, and register them in `entries.json` and `package.json#exports`. Add no dependency there. Shared logic goes in `packages/core` and runs in Hermes, which lacks `toSorted` and parts of `Intl`.
- Text does not inherit styles. Split a component's `className` with `scoped()`, and use `Text` for text in views of your own. Pick a weight by font family (`font-sans-medium`, not `font-medium`).
- Use logical sides (`ps-`, `end-`), and no `group-*`, `has-*`, child or hover selectors: free Uniwind drops them silently. Run `vp run native:classes` after changing a class.
- Keep the web's control sizes and grow the touch area to 44 points with `hitSlop`.
- A component needs one full-screen example per file in `apps/native/src/examples/<name>`, a page in `packages/content/native/components`, and tests. A primitive needs a page in `packages/content/native/primitives` and a row in `packages/react-native/README.md`.
- Test with `vp run native:test` (Jest, not `vp test`) and regenerate with `vp run native:registry`. Use the `native` commit scope for changes that belong only in the native changelog.
- Expo decides its packages' versions: raise them with `vp exec expo install --fix` in `apps/native`. A package with native code needs a new development build.
- Start the emulator only when the user agrees, and never stop a Metro server you did not start.
