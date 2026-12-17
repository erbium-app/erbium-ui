---
title: "Kbd"
description: "Displays keyboard shortcuts for the current platform."
---

## Usage

Displays a platform-aware shortcut. Pass the stored binding to `hotkey`; TanStack Hotkeys formats it for macOS, Windows, or Linux. Physical bindings such as `[KeyW]` follow the user's keyboard layout in Chromium browsers, so the label reads `Z` on an AZERTY keyboard.

**Import:** `@erbium/ui/components/kbd`

```tsx
<Kbd hotkey="Mod+K" />
```

## Registering shortcuts

`Kbd` only renders a binding; it does not register one. For a button, pass the binding to the button itself: `hotkey` registers a shortcut that clicks the button while it is mounted, enabled, and not loading, and sets `aria-keyshortcuts`. A `ButtonShortcut` inside it labels the same binding, so the label and the shortcut cannot drift apart.

```tsx
<Button hotkey="Mod+S" onClick={save}>
  Save
  <ButtonShortcut />
</Button>
```

For any other action, register the behavior with `useHotkey` from `@tanstack/react-hotkeys` in the component that owns it, and display the same binding with `Kbd`. Components that ship shortcuts register them the same way: `SidebarRoot` toggles with `Mod+B`, and `CommandDialog` toggles with `Mod+K`.

A shortcut repeats while its keys are held. Pass `requireReset: true` for one that toggles something, as `SidebarRoot` does, so it runs once per press.

A disabled or busy button, or one paused behind a dialog, still keeps its `Ctrl` or `Cmd` shortcut from the browser, so a disabled `Mod+S` does not open the save dialog. Editing shortcuts, such as `Mod+C` and `Mod+Z`, and keys without `Ctrl` or `Cmd` stay with the browser.

## Announcing shortcuts

`Button` and `SidebarTrigger` set `aria-keyshortcuts` themselves. On any other control that has a shortcut, set it with `useFormatForAria` from `@tanstack/react-hotkeys`. It resolves the platform and returns `undefined` while the shortcut cannot fire, so screen readers announce only working shortcuts.

```tsx
const formatForAria = useFormatForAria();

<Toggle aria-label="Bold" aria-keyshortcuts={formatForAria("Mod+B")} />;
```

## Single-key shortcuts

Shortcuts made of keys that type a character, alone or with `Shift`, such as `G`, `?`, or `["G", "H"]`, need a user setting that turns them off ([WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts.html)). Bind the setting to `suspendCharacterKeys` on a provider at the root of the app:

```tsx
<HotkeysProvider suspendCharacterKeys={!settings.singleKeyShortcuts}>
  <App />
</HotkeysProvider>
```

While suspended, those shortcuts do not fire, their `KbdHint` stays hidden, and their buttons drop `aria-keyshortcuts`. Chords with `Control`, `Alt`, or `Meta`, keys such as `Escape`, and shortcuts targeted at one element keep working. A `Kbd` or `ButtonShortcut` label still shows, so hide it with the same setting.

## Shortcut hints

A control whose shortcut has no visible label can reveal it on demand. `KbdHint` renders the shortcut in a `Badge` above its container while the user holds a modifier of a shortcut that can fire right now, or is partway through its sequence. It waits a moment first, so a shortcut pressed at full speed shows nothing. By default it stays hidden for shortcuts that nothing registers, shortcuts in a suspended scope (such as page shortcuts behind an open dialog), and single keys. Pass `exact` to require every modifier.

`HotkeysProvider` sets this for the whole app. `defaultOptions.hotkeyHint` changes `delay` and `exact`, and `hotkeyHintMode` shows hints at all times or never:

```tsx
<HotkeysProvider
  defaultOptions={{ hotkeyHint: { delay: 400 } }}
  hotkeyHintMode={settings.hintMode}
>
  <App />
</HotkeysProvider>
```

`Button` renders the hint for its `hotkey` unless a `ButtonShortcut` already labels it, and `SidebarTrigger` renders the hint for `Mod+B`. For other controls, render `KbdHint` inside a `relative` container:

```tsx
<div className="relative">
  <Toggle aria-label="Bold" />
  <KbdHint hotkey="Mod+B" />
</div>
```

The badge is anchored with Base UI's positioner, the same one tooltips use, so it never covers its own control. It renders in a portal, so `overflow: hidden` ancestors such as button groups do not clip it, and it flips below the control at the top of the viewport. It is centred by default, so the badges of adjacent controls do not run into each other. `side` and `align` are logical and follow the reading direction: `align="end"` puts the badge over the top right corner in LTR and the top left corner in RTL. Leave room above a row of controls, or pass `side="bottom"` when the space above is taken, because the badge covers whatever sits there while the modifier is held.

## Server rendering

`defaultOptions.formatForDisplay` on a provider sets `useSymbols`, `keyLabels` and separators for every label, and a `useSymbols` prop overrides it.

Labels use the platform of the nearest `HotkeysProvider` from `@tanstack/react-hotkeys`, or the browser's platform after hydration. Without a provider, server-rendered HTML shows Windows and Linux labels, and macOS users see them switch to `⌘` when the page hydrates. Server-rendered apps can avoid that by passing `detectPlatform(userAgent)` from the request's `User-Agent` header to `<HotkeysProvider defaultOptions={{ platform }}>`. Prerendered pages have no request, so they keep the switch.

## Portal container

A shortcut hint portals to the document body, which is hidden while another element is fullscreen. Pass that element as `container` on `KbdHint`, or as `hotkeyContainer` on `Button` and `SidebarTrigger`.
