import {
  Gesture,
  TimeSlider,
  useCreateTextTrack,
  useTranslator,
} from "@videojs/react";
import type { GestureProps, PlayerProps } from "@videojs/react";
import { settingsText } from "@videojs/react/i18n/text/menu";
import { labelText as volumeText } from "@videojs/react/i18n/text/volume";
import * as React from "react";

import { OverlayContext, useOverlayContext, useOverlayState } from "./overlay";
import { player, useVideoPlayer } from "./player";

/** "Settings" in the player's language, to name a settings button, which Video.js has no part for. */
const useSettingsLabel = (): string => useTranslator()(settingsText);

/** "Volume" in the player's language, to name a popup that holds the volume slider. */
const useVolumeLabel = (): string => useTranslator()(volumeText);

// Chapters and markers

/** A named section of the video. It ends where the next one starts, unless `endTime` says. */
interface VideoPlayerChapter {
  startTime: number;
  endTime?: number | undefined;
  title: string;
}

/** A point or span to show on the timeline. Times are in seconds. */
interface VideoPlayerMarker {
  startTime: number;
  /** Leave out to mark one moment. */
  endTime?: number | undefined;
  label?: string | undefined;
}

const markersTrack = { kind: "metadata", label: "markers" } as const;

/**
 * Cues that stay the same object while their content does, so an array written inline does not
 * replace the track on every render.
 */
const useStableCues = <TItem,>(items: readonly TItem[]): TItem[] => {
  const key = JSON.stringify(items);

  // SAFETY: The string was just made from an array of `TItem`, which holds only plain data.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return React.useMemo(() => JSON.parse(key) as TItem[], [key]);
};

const ChaptersTrack = ({
  chapters,
}: {
  chapters: readonly VideoPlayerChapter[];
}) => {
  const cues = useStableCues(
    chapters.map(({ endTime, startTime, title }) => ({
      endTime,
      startTime,
      text: title,
    }))
  );

  useCreateTextTrack({ cues, kind: "chapters" });

  return null;
};

const MarkersTrack = ({
  markers,
}: {
  markers: readonly VideoPlayerMarker[];
}) => {
  const cues = useStableCues(
    markers.map(({ endTime, label, startTime }) => ({
      endTime,
      startTime,
      text: label,
    }))
  );

  useCreateTextTrack({ ...markersTrack, cues });

  return null;
};

/**
 * The title of the chapter at the playback position, or an empty string outside any chapter.
 * Renders again only when the chapter changes.
 */
const useCurrentChapter = (): string =>
  useVideoPlayer(
    (state) =>
      state.chaptersCues.find(
        (cue) =>
          state.currentTime >= cue.startTime && state.currentTime < cue.endTime
      )?.text ?? ""
  );

// Root

type VideoPlayerRootProps = PlayerProps<{
  title?: string;
  poster?: string;
  defaultPlaybackRates?: readonly number[];
}> & {
  /**
   * Chapters to show on the timeline. A `<track kind="chapters">` or chapters in the stream take
   * their place.
   */
  chapters?: readonly VideoPlayerChapter[] | undefined;
  /** Points and spans for `VideoPlayer.Markers`. */
  markers?: readonly VideoPlayerMarker[] | undefined;
};

/**
 * Creates one player and shares it with everything inside. It renders no element, so a chapter
 * list or a transcript beside the video can use the same player.
 */
const VideoPlayerRoot = ({
  chapters,
  children,
  markers,
  ...props
}: VideoPlayerRootProps) => {
  const overlay = useOverlayState();

  return (
    <player.Player {...props}>
      <OverlayContext value={overlay}>
        {chapters === undefined ? null : <ChaptersTrack chapters={chapters} />}
        {markers === undefined ? null : <MarkersTrack markers={markers} />}
        {children}
      </OverlayContext>
    </player.Player>
  );
};

type VideoPlayerMarkersProps = Omit<
  React.ComponentProps<typeof TimeSlider.Markers>,
  "filter"
>;

/** The root's `markers` on a `VideoPlayer.TimeSlider`. */
const VideoPlayerMarkers = (props: VideoPlayerMarkersProps) => (
  <TimeSlider.Markers filter={markersTrack} {...props} />
);

// Gestures: the bindings of Video.js's own video skin.

const gestures: readonly GestureProps[] = [
  { action: "togglePaused", pointer: "mouse", region: "center", type: "tap" },
  { action: "toggleControls", pointer: "touch", type: "tap" },
  { action: "seekStep", region: "left", type: "doubletap" },
  { action: "toggleFullscreen", region: "center", type: "doubletap" },
  { action: "seekStep", region: "right", type: "doubletap" },
];

/** Clicks, taps and double taps on the container. */
const VideoPlayerGestures = ({ disabled = false }: { disabled?: boolean }) => {
  const { suspended } = useOverlayContext("VideoPlayer.Gestures");

  return gestures.map((gesture) => (
    <Gesture
      key={`${gesture.type}-${gesture.action}-${gesture.region ?? "all"}`}
      {...gesture}
      disabled={disabled || suspended}
    />
  ));
};

export {
  useCurrentChapter,
  useSettingsLabel,
  useVolumeLabel,
  VideoPlayerGestures,
  VideoPlayerMarkers,
  VideoPlayerRoot,
};

export type {
  VideoPlayerChapter,
  VideoPlayerMarker,
  VideoPlayerMarkersProps,
  VideoPlayerRootProps,
};
