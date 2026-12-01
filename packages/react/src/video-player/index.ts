import {
  BufferingIndicator,
  CaptionsButton,
  Container,
  Controls,
  ErrorDialog,
  FullscreenButton,
  Gesture,
  MuteButton,
  PiPButton,
  PlayButton,
  Poster,
  SeekButton,
  Slider,
  StatusAnnouncer,
  Thumbnail,
  Time,
  TimeSlider,
  VolumeSlider,
} from "@videojs/react";
import { Video } from "@videojs/react/video";

import { VideoPlayerHotkeys } from "./hotkeys";
import {
  VideoPlayerGestures,
  VideoPlayerMarkers,
  VideoPlayerRoot,
} from "./parts";

/**
 * A video player on Video.js 10. `Root` holds the player and `Container` is the box that goes
 * fullscreen. `Hotkeys` registers its shortcuts with TanStack Hotkeys, `Gestures` and `Markers`
 * add this package's defaults, and the other parts are Video.js's own, unstyled.
 */
const VideoPlayer = {
  BufferingIndicator,
  CaptionsButton,
  Container,
  Controls,
  ErrorDialog,
  FullscreenButton,
  Gesture,
  MuteButton,
  PiPButton,
  PlayButton,
  Poster,
  SeekButton,
  Slider,
  StatusAnnouncer,
  Thumbnail,
  Time,
  TimeSlider,
  Video,
  VolumeSlider,
  Gestures: VideoPlayerGestures,
  Hotkeys: VideoPlayerHotkeys,
  Markers: VideoPlayerMarkers,
  Root: VideoPlayerRoot,
};

export { VideoPlayer };

export { useCurrentChapter, useSettingsLabel, useVolumeLabel } from "./parts";

export {
  useVideoPlayerHotkeyOptions,
  videoPlayerHotkeys,
  VideoPlayerShortcuts,
} from "./hotkeys";

export { useVideoPlayerOverlay } from "./overlay";

export { useVideoPlayer } from "./player";

export {
  I18nProvider,
  useActiveTextCues,
  useAudioTrackOptions,
  useCaptionsOptions,
  useCreateTextTrack,
  useLocale,
  useMedia,
  usePlaybackRateOptions,
  useQualityOptions,
  useTextTracks,
} from "@videojs/react";

export type {
  VideoPlayerChapter,
  VideoPlayerMarker,
  VideoPlayerMarkersProps,
  VideoPlayerRootProps,
} from "./parts";

export type { VideoPlayerHotkeyId, VideoPlayerShortcutsProps } from "./hotkeys";

export type { VideoPlayerOverlay } from "./overlay";

export type { ThumbnailImage } from "@videojs/react";
