---
title: "Video Player"
description: "A video player block with chapters, preview thumbnails, captions, audio tracks, speed and quality, built on Video.js."
---

## Installation

```sh
bunx shadcn@latest add @erbium/video-player
```

Video Player is a block: one file that composes the player from Erbium's components. With the default aliases, import its parts from `@/components/blocks/video-player`. In a workspace using the Erbium UI package, import them from `@erbium/ui/blocks/video-player`.

## Usage

A player in Erbium's design for video files and HLS streams. Video.js 10 runs playback; every control is a part you can use, move or replace.

```tsx
<VideoPlayer title="Launch trailer" chapters={chapters}>
  <VideoPlayerContainer>
    <VideoPlayerVideo src="/trailer.mp4" poster="/trailer.webp">
      <track kind="captions" src="/trailer.en.vtt" srcLang="en" label="English" />
    </VideoPlayerVideo>
    <VideoPlayerDefaultLayout />
  </VideoPlayerContainer>
</VideoPlayer>
```

- `VideoPlayer` holds the state and renders no element. Anything inside it can read and control the player.
- `VideoPlayerContainer` is the box that goes fullscreen. It is 16:9; for other videos set an aspect class, such as `aspect-9/16`.
- `VideoPlayerDefaultLayout` is every control in its usual place.

## HLS streams

Use `VideoPlayerHlsVideo` for an `.m3u8` source. It plays through Video.js's streaming engine.

```tsx
<VideoPlayerHlsVideo src={manifestUrl} poster={posterUrl} />
```

Qualities, audio tracks and subtitles in the stream appear in the settings menu.

## Chapters and markers

Pass them to `VideoPlayer`, with times in seconds. A chapter ends where the next one starts.

```tsx
<VideoPlayer
  chapters={[
    { startTime: 0, title: "Intro" },
    { startTime: 42, title: "Demo" },
  ]}
  markers={[{ startTime: 61, label: "Release" }]}
>
```

Chapters split the timeline into segments and name the one under the pointer. A `<track kind="chapters">`, or chapters in the stream, take the place of the prop. Define large arrays outside render.

## Preview thumbnails

Point a metadata track labelled `thumbnails` at a WebVTT file of images or sprite regions. Set `crossOrigin` on the video when the file is on another origin.

```tsx
<VideoPlayerVideo src={src} crossOrigin="anonymous">
  <track kind="metadata" label="thumbnails" src="/storyboard.vtt" default />
</VideoPlayerVideo>
```

Images you already hold go in `thumbnails` on `VideoPlayerDefaultLayout` or `VideoPlayerTimeline`: `{ url, startTime, endTime? }[]`.

## Compose controls

Build your own layout from the parts. The controls hide while the video plays untouched.

```tsx
<VideoPlayerContainer>
  <VideoPlayerVideo src={src} />
  <VideoPlayerBuffering />
  <VideoPlayerError />
  <VideoPlayerControls>
    <VideoPlayerTimeline />
    <VideoPlayerControlBar>
      <VideoPlayerPlayButton />
      <VideoPlayerTime />
      <VideoPlayerSpacer />
      <VideoPlayerFullscreenButton />
    </VideoPlayerControlBar>
  </VideoPlayerControls>
</VideoPlayerContainer>
```

Give your own button the same look with `VideoPlayerButton`, which needs an `aria-label` for its name and tooltip.

`VideoPlayerVolume` is a mute button with an upright slider in a popup, which opens on hover or keyboard focus. Pressing the button mutes. Touch screens get the button alone.

## Control the player

`useVideoPlayer(selector)` reads state and actions inside `VideoPlayer`, and renders again only when the selected value changes.

```tsx
const currentTime = useVideoPlayer((state) => state.currentTime);
const seek = useVideoPlayer((state) => state.seek);
```

`useCurrentChapter()` returns the title of the chapter that is playing. `state.chaptersCues` lists the player's chapters, wherever they came from.

A popup of your own needs `useVideoPlayerOverlay(open)`. While it is open the controls stay and shortcuts pause; in fullscreen it must portal into the player. Every Erbium popup and modal takes the `container` for that.

```tsx
const { popupProps, portalContainer } = useVideoPlayerOverlay(open);

<PopoverContent container={portalContainer} {...popupProps} />;
```

## Changing videos

Change `src` on the video. The player stays, with its volume and speed.

## Keyboard

Shortcuts are registered with [TanStack Hotkeys](https://tanstack.com/hotkeys) and work while focus is in the player. They appear in `useHotkeyRegistrations()` and the devtools, in the group “Video player”.

| Key           | Action                   | Id after `videoPlayer.`    |
| ------------- | ------------------------ | -------------------------- |
| `Space`, `K`  | Play or pause            | `togglePaused`, `…Alt`     |
| `←`, `J`      | Seek back 10 seconds     | `seekBackward`, `…Alt`     |
| `→`, `L`      | Seek forward 10 seconds  | `seekForward`, `…Alt`      |
| `↑` `↓`       | Volume                   | `volumeUp`, `volumeDown`   |
| `0`–`9`       | Jump to 0%–90%           | `seekTo0` to `seekTo90`    |
| `Home`, `End` | Jump to the start or end | `seekToStart`, `seekToEnd` |
| `<`, `>`      | Slower or faster         | `slower`, `faster`         |
| `M`           | Mute                     | `toggleMuted`              |
| `C`           | Captions                 | `toggleCaptions`           |
| `F`           | Fullscreen               | `toggleFullscreen`         |
| `I`           | Picture in picture       | `togglePictureInPicture`   |

### Change them

Declare them with the app's own shortcuts. The player finds them by id, so a user's change applies to every player. `null` unbinds one.

```tsx
import { defineAppHotkeys, HotkeysProvider } from "@tanstack/react-hotkeys";
import { videoPlayerHotkeys } from "@erbium/ui/blocks/video-player";

const appHotkeys = defineAppHotkeys({ ...videoPlayerHotkeys, "doc.save": { hotkey: "Mod+S" } });

<HotkeysProvider appHotkeys={appHotkeys} customHotkeys={saved} onCustomHotkeysChange={save}>
  <App />
</HotkeysProvider>;
```

To change a default for the whole app, add the entry after the spread: `"videoPlayer.togglePausedAlt": { ...videoPlayerHotkeys["videoPlayer.togglePausedAlt"], hotkey: "P" }`.

### Add your own

`useVideoPlayerHotkeyOptions()` gives a shortcut the player's reach: it works while focus is in the player and pauses while a menu is open. Call it inside `VideoPlayerContainer`.

```tsx
const BookmarkHotkey = () => {
  useHotkey("B", addBookmark, useVideoPlayerHotkeyOptions());

  return null;
};
```

`shortcuts={false}` on `VideoPlayerContainer` turns the player's shortcuts off.

## Gestures

A click plays or pauses; a double click goes fullscreen, or seeks near either side. A tap shows the controls. `gestures={false}` on `VideoPlayerContainer` turns them off.

## Language and direction

Wrap the player in `VideoPlayerI18nProvider` to translate its names, menus and messages. Without one they are in English. The timeline and control bar stay left to right, as media controls do; menus follow the app's direction.

```tsx
<VideoPlayerI18nProvider locale="fa">{player}</VideoPlayerI18nProvider>
```

## Not included yet

| Missing                                      | For now                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| Playlists and autoplaying the next video     | Change `src` yourself.                                                       |
| Cloudflare Stream helpers                    | Play the HLS manifest URL. Its captions and audio tracks are not yet tested. |
| hls.js                                       | Video.js also ships an hls.js adapter you can use in place of the video.     |
| DRM, ads, casting and AirPlay                | Use Video.js's own features.                                                 |
| Live and DVR controls                        | The controls are made for videos with a known length.                        |
| Custom caption rendering and caption styling | The browser draws captions.                                                  |
| Retry after an error                         | The message can be dismissed. Change `src` to load again.                    |
| Pausing other players when one starts        | Pause them from your app.                                                    |
| Transcript panel and audio-only player       | Build them on `useVideoPlayer` and the text track hooks.                     |
| Editing: trim, frame stepping, multi-track   | Not planned for this player yet.                                             |
| Marker labels on the timeline                | Show labels in your own list.                                                |

## API

| Part                                | Props                                                                           |
| ----------------------------------- | ------------------------------------------------------------------------------- |
| `VideoPlayer`                       | `chapters`, `markers`, `title`, `poster`, `defaultPlaybackRates`.               |
| `VideoPlayerContainer`              | `shortcuts` (`true`), `gestures` (`true`), `div` props.                         |
| `VideoPlayerVideo`                  | `<video>` props. `playsInline` and `preload="metadata"` by default.             |
| `VideoPlayerHlsVideo`               | `<video>` props and the HLS engine's props.                                     |
| `VideoPlayerDefaultLayout`          | `thumbnails`.                                                                   |
| `VideoPlayerControls`               | `div` props.                                                                    |
| `VideoPlayerTimeline`               | `thumbnails`, Video.js time slider props.                                       |
| `VideoPlayerControlBar`             | `div` props.                                                                    |
| `VideoPlayerSeekButton`             | `seconds` (`10`; negative goes back).                                           |
| `VideoPlayerSettings`               | `label` (“Settings” in the player's language).                                  |
| `VideoPlayerButton`                 | `icon`, `hotkeys` (ids to announce), `tooltip`, `aria-label`, `Button` props.   |
| `VideoPlayerBuffering`, `…Error`    | A spinner while data loads, and a short message on failure.                     |
| `…PlayButton`, `…MuteButton`        | Video.js button props.                                                          |
| `…Volume`, `…Time`, `…ChapterTitle` | The mute button with its slider popup, the times, and the current chapter.      |
| `…CaptionsButton`                   | Video.js button props. Hidden without captions.                                 |
| `…PictureInPictureButton`           | Video.js button props.                                                          |
| `…FullscreenButton`, `…Spacer`      | Video.js button props, and a gap that pushes the following controls to the end. |

For another look, use the [unstyled Video Player](/docs/react/video-player).
