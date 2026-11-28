---
title: "Video Player"
description: "Headless video player on Video.js 10, with chapters, markers, shortcuts, gestures and popups that work in fullscreen."
---

[Video.js 10](https://videojs.org) runs playback, tracks and sliders. This entry creates the player, adds chapters and markers from data, registers shortcuts with [TanStack Hotkeys](https://tanstack.com/hotkeys), binds gestures, and connects your menus to the player. Use [styled Video Player](/docs/blocks/video-player) for Erbium's controls.

**Import:** `@erbium-ui/react/video-player`

`@videojs/react` 10.7 and `@tanstack/react-hotkeys` 0.29 are optional peer dependencies, so install them too:

```bash
npm install @erbium-ui/react @videojs/react@~10.7.0 @tanstack/react-hotkeys@^0.29.0
```

## Anatomy

```tsx
<VideoPlayer.Root chapters={chapters} markers={markers}>
  <VideoPlayer.Container>
    <VideoPlayer.Video src="/video.mp4" />
    <VideoPlayer.Controls.Root>
      <VideoPlayer.Controls.Content>
        <VideoPlayer.TimeSlider.Root>
          <VideoPlayer.TimeSlider.Track>
            <VideoPlayer.TimeSlider.Fill />
          </VideoPlayer.TimeSlider.Track>
          <VideoPlayer.Markers renderMarker={(props) => <div {...props} />} />
          <VideoPlayer.TimeSlider.Thumb />
        </VideoPlayer.TimeSlider.Root>
        <VideoPlayer.PlayButton />
      </VideoPlayer.Controls.Content>
    </VideoPlayer.Controls.Root>
    <VideoPlayer.Hotkeys />
    <VideoPlayer.Gestures />
  </VideoPlayer.Container>
</VideoPlayer.Root>
```

`Root` holds one player and renders no element. `Container` is the box that goes fullscreen and takes the keyboard.

Most parts are Video.js's own: see its documentation for their props, `data-*` attributes and CSS variables. They accept `render`, and `className` and `style` as values or functions of their state.

## HLS streams

`@erbium-ui/react/video-player/hls` exports `HlsVideo`, Video.js's streaming engine. Use it in place of `VideoPlayer.Video`.

```tsx
import { HlsVideo } from "@erbium-ui/react/video-player/hls";

<HlsVideo src={manifestUrl} playsInline />;
```

## Chapters and markers

`chapters` become a chapters text track and `markers` a metadata track labelled `markers`. Both take times in seconds, and may be written inline. Chapters from a `<track>` or the stream take the place of the prop.

`VideoPlayer.Markers` places the markers on a time slider. `useCurrentChapter()` returns the playing chapter's title, or `""`.

## Shortcuts

`VideoPlayer.Hotkeys` registers `videoPlayerHotkeys` on the container: the keys of Video.js's video skin, each with a name in the group “Video player”. [The Video Player block](/docs/blocks/video-player#keyboard) lists them.

- Spread `videoPlayerHotkeys` into `defineAppHotkeys` to list and rebind them with your app's shortcuts. The player uses an app hotkey with the same id.
- `useVideoPlayerHotkeyOptions()` returns the `target`, `enabled` and `ignoreDefaultPrevented` options for a shortcut of your own.
- `<VideoPlayerShortcuts ids={["videoPlayer.toggleMuted"]}>{(shortcuts) => …}</VideoPlayerShortcuts>` gives the `aria-keyshortcuts` value for a control, or `undefined` while none can fire.
- Arrows, `Home` and `End` listen during capture, so they work inside a dialog. A focused slider keeps them.

Video.js's own `Hotkey` is not exported, so every shortcut is in one registry.

## State

`useVideoPlayer(selector)` reads state and actions from the player, and renders again only when the selected value changes. Without a selector it returns the store, for handlers.

```tsx
const paused = useVideoPlayer((state) => state.paused);
const setPlaybackRate = useVideoPlayer((state) => state.setPlaybackRate);
```

Video.js's `useCaptionsOptions`, `useAudioTrackOptions`, `useQualityOptions` and `usePlaybackRateOptions` return a setting as `{ label, value, selectedLabel, options, setValue, disabled, hidden }`, ready for a menu. `useTextTracks`, `useActiveTextCues`, `useCreateTextTrack` and `useMedia` are exported too.

## Menus and popups

Popups from another library need `useVideoPlayerOverlay(open)`:

- While `open`, the controls stay visible and shortcuts and gestures pause. A press that closes the popup is not a tap.
- `portalContainer` is the container in fullscreen, where nothing outside it is shown.
- `popupProps` keep the container from taking focus when a pointer is released in the popup.

```tsx
const [open, setOpen] = useState(false);
const { popupProps, portalContainer } = useVideoPlayerOverlay(open);

<Menu.Root open={open} onOpenChange={setOpen}>
  <Menu.Portal container={portalContainer}>
    <Menu.Positioner>
      <Menu.Popup {...popupProps}>…</Menu.Popup>
    </Menu.Positioner>
  </Menu.Portal>
</Menu.Root>;
```

## Language

`I18nProvider` translates Video.js's labels and messages. Pass `locale`, and `translations` to override strings. `useSettingsLabel()` and `useVolumeLabel()` return “Settings” and “Volume” in that language.

## Not included yet

Playlists, Cloudflare helpers, live and DVR controls, DRM, ads, casting, error retry and editing tools. Video.js provides parts for several of these; import them from `@videojs/react` inside `VideoPlayer.Root`.

## API

| Part                 | Description                                                                     |
| -------------------- | ------------------------------------------------------------------------------- |
| `Root`               | `chapters`, `markers`, `title`, `poster`, `defaultPlaybackRates`.               |
| `Hotkeys`            | The player's shortcuts. `disabled`.                                             |
| `Gestures`           | Tap and double tap actions of Video.js's video skin. `disabled`.                |
| `Markers`            | Video.js `TimeSlider.Markers` with the root's markers. Needs `renderMarker`.    |
| `Container`, `Video` | The player's box and a native video.                                            |
| Buttons              | Play, seek, mute, captions, picture in picture (`PiPButton`) and fullscreen.    |
| Sliders              | `TimeSlider`, `VolumeSlider`, `Slider` (with `Slider.Thumbnail` for previews).  |
| Display              | `Controls`, `Time`, `Poster`, `Thumbnail`, `BufferingIndicator`, `ErrorDialog`. |
| Input                | `Gesture` for bindings of your own, and `StatusAnnouncer` for messages.         |

| Chapter or marker | Type     | Description                                     |
| ----------------- | -------- | ----------------------------------------------- |
| `startTime`       | `number` | Seconds.                                        |
| `endTime`         | `number` | Optional. A chapter runs to the next one.       |
| `title`           | `string` | A chapter's name.                               |
| `label`           | `string` | A marker's name, for your own lists. Not drawn. |
