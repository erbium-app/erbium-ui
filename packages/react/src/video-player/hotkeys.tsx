import {
  useAppHotkeys,
  useFormatForAria,
  useHotkeys,
  useHotkeysContext,
} from "@tanstack/react-hotkeys";
import type {
  AppHotkey,
  AppHotkeyInput,
  UseHotkeyDefinition,
} from "@tanstack/react-hotkeys";
import { DEFAULT_SEEK_STEP, useContainer } from "@videojs/react";
import type { VideoPlayerStore } from "@videojs/react";
import * as React from "react";

import { useOverlayContext } from "./overlay";
import { useVideoPlayer } from "./player";

/** How far the volume keys move, from 0 to 1. */
const volumeStep = 0.05;

const group = "Video player";

/* A held key must not flicker a toggle. */
const once = { requireReset: true } as const;

/*
 * A dialog around the player stops arrows, Home and End on their way out, so the container hears
 * these first. A focused slider keeps them, as does any other control that uses them itself.
 */
const early = { capture: true, ignoreInputs: true } as const;

const jump = <TKey extends string>(hotkey: TKey, percent: number) => ({
  hotkey,
  meta: { group, name: `Jump to ${percent}%` },
});

/**
 * Every shortcut of the player. Spread it into the app's `defineAppHotkeys`, and users can see and
 * change these with the app's other shortcuts. `Alt` entries are second keys for one action.
 */
const videoPlayerHotkeys = {
  "videoPlayer.faster": { hotkey: ">", meta: { group, name: "Play faster" } },
  "videoPlayer.seekBackward": {
    hotkey: "ArrowLeft",
    meta: { group, name: "Seek back" },
    options: early,
  },
  "videoPlayer.seekBackwardAlt": {
    hotkey: "J",
    meta: { group, name: "Seek back" },
  },
  "videoPlayer.seekForward": {
    hotkey: "ArrowRight",
    meta: { group, name: "Seek forward" },
    options: early,
  },
  "videoPlayer.seekForwardAlt": {
    hotkey: "L",
    meta: { group, name: "Seek forward" },
  },
  "videoPlayer.seekTo0": jump("0", 0),
  "videoPlayer.seekTo10": jump("1", 10),
  "videoPlayer.seekTo20": jump("2", 20),
  "videoPlayer.seekTo30": jump("3", 30),
  "videoPlayer.seekTo40": jump("4", 40),
  "videoPlayer.seekTo50": jump("5", 50),
  "videoPlayer.seekTo60": jump("6", 60),
  "videoPlayer.seekTo70": jump("7", 70),
  "videoPlayer.seekTo80": jump("8", 80),
  "videoPlayer.seekTo90": jump("9", 90),
  "videoPlayer.seekToEnd": {
    hotkey: "End",
    meta: { group, name: "Jump to the end" },
    options: early,
  },
  "videoPlayer.seekToStart": {
    hotkey: "Home",
    meta: { group, name: "Jump to the start" },
    options: early,
  },
  "videoPlayer.slower": { hotkey: "<", meta: { group, name: "Play slower" } },
  "videoPlayer.toggleCaptions": {
    hotkey: "C",
    meta: { group, name: "Show or hide captions" },
    options: once,
  },
  "videoPlayer.toggleFullscreen": {
    hotkey: "F",
    meta: { group, name: "Enter or exit fullscreen" },
    options: once,
  },
  "videoPlayer.toggleMuted": {
    hotkey: "M",
    meta: { group, name: "Mute or unmute" },
    options: once,
  },
  "videoPlayer.togglePaused": {
    hotkey: "Space",
    meta: { group, name: "Play or pause" },
    options: once,
  },
  "videoPlayer.togglePausedAlt": {
    hotkey: "K",
    meta: { group, name: "Play or pause" },
    options: once,
  },
  "videoPlayer.togglePictureInPicture": {
    hotkey: "I",
    meta: { group, name: "Picture in picture" },
    options: once,
  },
  "videoPlayer.volumeDown": {
    hotkey: "ArrowDown",
    meta: { group, name: "Volume down" },
    options: early,
  },
  "videoPlayer.volumeUp": {
    hotkey: "ArrowUp",
    meta: { group, name: "Volume up" },
    options: early,
  },
} as const;

type VideoPlayerHotkeyId = keyof typeof videoPlayerHotkeys;

/** The app hotkeys that stand in for the player's own, by id. */
type DeclaredHotkeys = Readonly<Record<string, AppHotkey | undefined>>;

const noDeclaredHotkeys: DeclaredHotkeys = {};

type PlayerState = VideoPlayerStore["state"];

/* A browser rejects playing or going fullscreen when it refuses to; a key press has no caller. */
const ignoreRejection = (request: Promise<unknown>) => {
  request.catch(() => {
    // Nothing to report to: the player's state already shows that nothing happened.
  });
};

const seekToPercent = (state: PlayerState, percent: number) => {
  if (Number.isFinite(state.duration) && state.duration > 0) {
    ignoreRejection(state.seek((percent / 100) * state.duration));
  }
};

const seekBy = (state: PlayerState, seconds: number) => {
  ignoreRejection(state.seek(state.currentTime + seconds));
};

const changeRate = (state: PlayerState, direction: 1 | -1) => {
  const beyond = state.playbackRates.filter(
    (rate) => (rate - state.playbackRate) * direction > 0
  );

  if (beyond.length > 0) {
    state.setPlaybackRate(
      direction === 1 ? Math.min(...beyond) : Math.max(...beyond)
    );
  }
};

const togglePaused = (state: PlayerState) => {
  // A pending autoplay counts as playing, so the toggle cancels it, as the play button does.
  if (state.paused && !state.autoplaying) {
    ignoreRejection(state.play());
  } else {
    state.pause();
  }
};

const toggleFullscreen = (state: PlayerState) => {
  ignoreRejection(
    state.isFullscreen ? state.exitFullscreen() : state.requestFullscreen()
  );
};

const togglePictureInPicture = (state: PlayerState) => {
  ignoreRejection(
    state.isPictureInPicture
      ? state.exitPictureInPicture()
      : state.requestPictureInPicture()
  );
};

type PlayerAction = (state: PlayerState) => void;

const jumpTo =
  (percent: number): PlayerAction =>
  (state) => {
    seekToPercent(state, percent);
  };

const seekBack: PlayerAction = (state) => {
  seekBy(state, -DEFAULT_SEEK_STEP);
};

const seekForward: PlayerAction = (state) => {
  seekBy(state, DEFAULT_SEEK_STEP);
};

const actions: Record<VideoPlayerHotkeyId, PlayerAction> = {
  "videoPlayer.faster": (state) => {
    changeRate(state, 1);
  },
  "videoPlayer.seekBackward": seekBack,
  "videoPlayer.seekBackwardAlt": seekBack,
  "videoPlayer.seekForward": seekForward,
  "videoPlayer.seekForwardAlt": seekForward,
  "videoPlayer.seekTo0": jumpTo(0),
  "videoPlayer.seekTo10": jumpTo(10),
  "videoPlayer.seekTo20": jumpTo(20),
  "videoPlayer.seekTo30": jumpTo(30),
  "videoPlayer.seekTo40": jumpTo(40),
  "videoPlayer.seekTo50": jumpTo(50),
  "videoPlayer.seekTo60": jumpTo(60),
  "videoPlayer.seekTo70": jumpTo(70),
  "videoPlayer.seekTo80": jumpTo(80),
  "videoPlayer.seekTo90": jumpTo(90),
  "videoPlayer.seekToEnd": jumpTo(100),
  "videoPlayer.seekToStart": jumpTo(0),
  "videoPlayer.slower": (state) => {
    changeRate(state, -1);
  },
  "videoPlayer.toggleCaptions": (state) => {
    state.toggleSubtitles();
  },
  "videoPlayer.toggleFullscreen": toggleFullscreen,
  "videoPlayer.toggleMuted": (state) => {
    // Volume 0 reads as muted, so the toggle unmutes it rather than muting again.
    state.setMuted(!(state.muted || state.volume === 0));
  },
  "videoPlayer.togglePaused": togglePaused,
  "videoPlayer.togglePausedAlt": togglePaused,
  "videoPlayer.togglePictureInPicture": togglePictureInPicture,
  "videoPlayer.volumeDown": (state) => {
    state.setVolume(state.volume - volumeStep);
  },
  "videoPlayer.volumeUp": (state) => {
    state.setVolume(state.volume + volumeStep);
  },
};

/**
 * Options for a shortcut of your own that belongs to the player: it works while focus is in the
 * container and pauses while a popup of the player is open.
 *
 * ```ts
 * useHotkey("S", save, useVideoPlayerHotkeyOptions());
 * ```
 */
const useVideoPlayerHotkeyOptions = () => {
  const { suspended } = useOverlayContext("useVideoPlayerHotkeyOptions");
  const container = useContainer();

  return {
    enabled: !suspended,
    // The player's sliders and buttons handle their own keys and prevent the default.
    ignoreDefaultPrevented: true,
    target: container,
  };
};

const Bindings = ({
  declared,
  disabled,
}: {
  declared: DeclaredHotkeys;
  disabled: boolean;
}) => {
  const player = useVideoPlayer();
  const options = useVideoPlayerHotkeyOptions();
  const shared = { ...options, enabled: options.enabled && !disabled };

  // SAFETY: `Object.keys` of an object literal lists exactly its declared keys.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const ids = Object.keys(videoPlayerHotkeys) as VideoPlayerHotkeyId[];

  useHotkeys(
    ids.map((id): UseHotkeyDefinition => {
      const callback = () => {
        actions[id](player.state);
      };

      const own: AppHotkeyInput = videoPlayerHotkeys[id];
      // How a key is heard belongs to its action, so an app's own declaration keeps it.
      const heard = { ...own.options, ...shared };
      const appHotkey = declared[id];

      if (appHotkey !== undefined) {
        return { callback, hotkey: appHotkey, options: heard };
      }

      return {
        callback,
        hotkey: own.hotkey,
        options: { ...heard, meta: own.meta },
      };
    })
  );

  return null;
};

const DeclaredBindings = ({ disabled }: { disabled: boolean }) => (
  <Bindings declared={useAppHotkeys()} disabled={disabled} />
);

/* `useAppHotkeys` needs a provider that declares app hotkeys, so ask for one first. */
const useHasAppHotkeys = () =>
  (useHotkeysContext()?.appHotkeysStore ?? null) !== null;

/**
 * The player's keyboard shortcuts, registered with TanStack Hotkeys on the container. An app
 * hotkey declared with one of their ids replaces that shortcut, with the user's custom key.
 */
const VideoPlayerHotkeys = ({ disabled = false }: { disabled?: boolean }) =>
  useHasAppHotkeys() ? (
    <DeclaredBindings disabled={disabled} />
  ) : (
    <Bindings declared={noDeclaredHotkeys} disabled={disabled} />
  );

const AriaShortcuts = ({
  children,
  declared,
  ids,
}: {
  children: (shortcuts: string | undefined) => React.ReactNode;
  declared: DeclaredHotkeys;
  ids: readonly VideoPlayerHotkeyId[];
}): React.ReactNode => {
  const formatForAria = useFormatForAria();

  const shortcuts = ids.flatMap((id) => {
    const appHotkey = declared[id];

    const hotkey =
      appHotkey === undefined
        ? videoPlayerHotkeys[id].hotkey
        : appHotkey.hotkey;

    return formatForAria(hotkey) ?? [];
  });

  return children(shortcuts.length > 0 ? shortcuts.join(" ") : undefined);
};

type VideoPlayerShortcutsProps = Omit<
  React.ComponentProps<typeof AriaShortcuts>,
  "declared"
>;

const DeclaredAriaShortcuts = (props: VideoPlayerShortcutsProps) => (
  <AriaShortcuts declared={useAppHotkeys()} {...props} />
);

/**
 * Passes the `aria-keyshortcuts` value of some shortcuts to the control that does the same thing.
 * It is `undefined` while none of them can fire.
 */
const VideoPlayerShortcuts = (props: VideoPlayerShortcutsProps) =>
  useHasAppHotkeys() ? (
    <DeclaredAriaShortcuts {...props} />
  ) : (
    <AriaShortcuts declared={noDeclaredHotkeys} {...props} />
  );

export {
  useVideoPlayerHotkeyOptions,
  VideoPlayerHotkeys,
  videoPlayerHotkeys,
  VideoPlayerShortcuts,
};

export type { VideoPlayerHotkeyId, VideoPlayerShortcutsProps };
