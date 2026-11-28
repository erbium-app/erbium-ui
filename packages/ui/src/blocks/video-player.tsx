import * as React from "react";
import {
  useAudioTrackOptions,
  useCaptionsOptions,
  useCurrentChapter,
  useLocale,
  usePlaybackRateOptions,
  useQualityOptions,
  useSettingsLabel,
  useVideoPlayer,
  useVideoPlayerOverlay,
  useVolumeLabel,
  VideoPlayer as VideoPlayerPrimitive,
  VideoPlayerShortcuts,
} from "@erbium-ui/react/video-player";
import { HlsVideo } from "@erbium-ui/react/video-player/hls";
import type { HlsVideoProps } from "@erbium-ui/react/video-player/hls";
import type {
  ThumbnailImage,
  VideoPlayerHotkeyId,
  VideoPlayerRootProps,
} from "@erbium-ui/react/video-player";
import type { IconName } from "@erbium/icons";
import { skeletonBlock } from "../lib/skeleton-hints";
import { cn } from "../lib/utils";
import { Button } from "../components/button";
import { Card, CardContent, CardDescription, CardMedia, CardTitle } from "../components/card";
import { Cascader, CascaderContent, CascaderList, CascaderTrigger } from "../components/cascader";
import type { CascaderNode } from "../components/cascader";
import { useDirection } from "../components/direction";
import { Icon } from "../components/icon";
import { Popover, PopoverContent, PopoverTrigger } from "../components/popover";
import { Spinner } from "../components/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/tooltip";

/*
 * Erbium's video player: the @erbium-ui/react video player (Video.js 10) with our controls. The
 * primitive owns playback, tracks, sliders, shortcuts and gestures; this file decides the look.
 * The container is always dark, since its controls lie on the video.
 */

/* The slider's thumb. Both of the player's sliders place it from the primitive's CSS variables. */
const thumbClassName =
  "absolute z-10 block size-thumb -translate-x-1/2 rounded-full border border-ring bg-background ring-focus-halo-strong transition-shadow select-none after:absolute after:-inset-2 hover:ring-3 focus-visible:bg-ring focus-visible:ring-3 focus-visible:outline-hidden active:ring-3";

const sliderClassName =
  "relative flex cursor-pointer touch-none select-none data-disabled:pointer-events-none data-disabled:opacity-50";

/*
 * The shade behind the controls: eased stops written by hand, which stay dark further up than the
 * eased gradient utilities do.
 */
const scrimClassName =
  "before:[background-image:linear-gradient(to_top,var(--overlay-base),color-mix(in_srgb,var(--overlay-base)_96%,transparent)_26%,color-mix(in_srgb,var(--overlay-base)_84%,transparent)_44%,color-mix(in_srgb,var(--overlay-base)_68%,transparent)_58%,color-mix(in_srgb,var(--overlay-base)_50%,transparent)_67%,color-mix(in_srgb,var(--overlay-base)_32%,transparent)_74%,color-mix(in_srgb,var(--overlay-base)_16%,transparent)_81%,color-mix(in_srgb,var(--overlay-base)_4%,transparent)_89%,transparent)]";

/**
 * Where a popup of the player goes, and the language and direction it reads in. A portaled popup
 * does not inherit them from the elements around the player.
 */
const usePopup = (open = false) => {
  const { popupProps, portalContainer } = useVideoPlayerOverlay(open);
  const dir = useDirection();
  const lang = useLocale();

  return { portalContainer, popupProps: { ...popupProps, dir, lang } };
};

// Player and container

const VideoPlayer = (props: VideoPlayerRootProps) => <VideoPlayerPrimitive.Root {...props} />;

type VideoPlayerContainerProps = React.ComponentProps<typeof VideoPlayerPrimitive.Container> & {
  /** Keyboard shortcuts while focus is in the player. */
  shortcuts?: boolean;
  /** Click and tap to play or pause, double click or tap to seek and go fullscreen. */
  gestures?: boolean;
};

/**
 * The player's box: what goes fullscreen and takes the keyboard. It is 16:9; set another
 * `aspect-*` class for other videos. Native captions move up while the controls show.
 */
const VideoPlayerContainer = ({
  children,
  className,
  gestures = true,
  shortcuts = true,
  ...props
}: VideoPlayerContainerProps) => (
  <VideoPlayerPrimitive.Container
    data-slot="video-player"
    {...skeletonBlock}
    className={cn(
      "dark group/video-player @container/video-player relative isolate aspect-video w-full overflow-hidden rounded-xl bg-overlay-base text-foreground outline-none focus-visible:ring-control focus-visible:ring-ring data-controls-visible:[&_video::-webkit-media-text-track-container]:-translate-y-20 [&:fullscreen]:aspect-auto [&:fullscreen]:rounded-none",
      className,
    )}
    {...props}
  >
    {children}
    <VideoPlayerPrimitive.StatusAnnouncer className="sr-only" />
    {shortcuts ? <VideoPlayerPrimitive.Hotkeys /> : null}
    {gestures ? <VideoPlayerPrimitive.Gestures /> : null}
  </VideoPlayerPrimitive.Container>
);

/** A video file the browser plays itself, such as MP4 or WebM. Add `<track>` elements inside. */
const VideoPlayerVideo = ({
  className,
  ...props
}: React.ComponentProps<typeof VideoPlayerPrimitive.Video>) => (
  <VideoPlayerPrimitive.Video
    data-slot="video-player-video"
    playsInline
    preload="metadata"
    className={cn("size-full object-contain", className)}
    {...props}
  />
);

/** An HLS stream (`.m3u8`), played by Video.js's streaming engine. Use it in place of `VideoPlayerVideo`. */
const VideoPlayerHlsVideo = ({ className, ...props }: HlsVideoProps) => (
  <HlsVideo
    data-slot="video-player-video"
    playsInline
    preload="metadata"
    className={cn("size-full object-contain", className)}
    {...props}
  />
);

// States

const VideoPlayerBuffering = ({
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof VideoPlayerPrimitive.BufferingIndicator>,
  "className" | "children"
> & { className?: string }) => (
  <VideoPlayerPrimitive.BufferingIndicator
    data-slot="video-player-buffering"
    className={cn(
      "pointer-events-none absolute inset-0 hidden place-content-center data-visible:grid",
      className,
    )}
    {...props}
  >
    <Spinner size="xl" />
  </VideoPlayerPrimitive.BufferingIndicator>
);

/*
 * Covers the video when playback fails: a short title and a button that dismisses it. Video.js's
 * longer explanation is left out.
 */
const VideoPlayerError = ({ className }: { className?: string }) => (
  <VideoPlayerPrimitive.ErrorDialog.Root>
    <VideoPlayerPrimitive.ErrorDialog.Popup
      // Video.js points this at a description, and there is none.
      aria-describedby={undefined}
      data-slot="video-player-error"
      className={cn(
        "absolute inset-0 z-20 flex flex-col items-center justify-center gap-related bg-overlay-base/80 p-panel text-center outline-hidden",
        className,
      )}
    >
      <VideoPlayerPrimitive.ErrorDialog.Title className="text-title" />
      <VideoPlayerPrimitive.ErrorDialog.Close render={<Button variant="secondary" size="sm" />} />
    </VideoPlayerPrimitive.ErrorDialog.Popup>
  </VideoPlayerPrimitive.ErrorDialog.Root>
);

// Controls

/** The controls over the bottom of the video. They hide while the video plays untouched. */
const VideoPlayerControls = ({ className, ...props }: React.ComponentProps<"div">) => (
  <VideoPlayerPrimitive.Controls.Root>
    <VideoPlayerPrimitive.Controls.Content
      data-slot="video-player-controls"
      className={cn(
        "absolute inset-x-0 bottom-0 z-10 flex flex-col px-2 pb-2 transition-opacity duration-200 not-data-visible:pointer-events-none not-data-visible:opacity-0 before:pointer-events-none before:absolute before:inset-x-0 before:-top-32 before:bottom-0 before:-z-10 motion-reduce:transition-none",
        scrimClassName,
        className,
      )}
      {...props}
    />
  </VideoPlayerPrimitive.Controls.Root>
);

/*
 * What the timeline shows at the pointer: a card with the frame there as its media, over one line
 * with the chapter and the time. Without a frame, the card holds that line alone.
 */
const VideoPlayerPreviewCard = ({ thumbnails }: { thumbnails: ThumbnailImage[] | undefined }) => {
  // The timeline is left-to-right in every language; its card reads in the player's.
  const dir = useDirection();

  return (
    <Card
      dir={dir}
      size="sm"
      className="w-max max-w-44 has-[>[data-slot=card-media][data-hidden]:first-child]:pt-(--card-spacing) data-[size=sm]:[--card-spacing:--spacing(2)] @max-sm/video-player:max-w-32"
    >
      <VideoPlayerPrimitive.Slider.Thumbnail.Root
        thumbnails={thumbnails}
        render={<CardMedia />}
        className="max-h-24 max-w-44 min-w-44 self-center data-hidden:hidden @max-sm/video-player:max-w-32 @max-sm/video-player:min-w-32"
      >
        <VideoPlayerPrimitive.Slider.Thumbnail.Image />
      </VideoPlayerPrimitive.Slider.Thumbnail.Root>
      <CardContent className="flex items-baseline gap-2">
        <VideoPlayerPrimitive.TimeSlider.ChapterTitle
          dir="auto"
          render={<CardTitle />}
          className="line-clamp-1 min-w-0 flex-1 break-all group-data-[size=sm]/card:text-metadata group-data-[size=sm]/card:font-medium empty:hidden"
        />
        <VideoPlayerPrimitive.TimeSlider.Value
          type="pointer"
          render={<CardDescription />}
          className="ms-auto text-metadata tabular-nums"
        />
      </CardContent>
    </Card>
  );
};

type VideoPlayerTimelineProps = Omit<
  React.ComponentProps<typeof VideoPlayerPrimitive.TimeSlider.Root>,
  "className" | "children"
> & {
  className?: string;
  /**
   * Preview images by time, shown while pointing at the timeline. A
   * `<track kind="metadata" label="thumbnails">` works without this prop.
   */
  thumbnails?: ThumbnailImage[] | undefined;
};

/**
 * The seek slider: the buffered range, a segment per chapter, markers, and a preview with the
 * thumbnail, chapter and time under the pointer. Media time runs left to right in any language.
 */
const VideoPlayerTimeline = ({ className, thumbnails, ...props }: VideoPlayerTimelineProps) => (
  <VideoPlayerPrimitive.TimeSlider.Root
    data-slot="video-player-timeline"
    dir="ltr"
    className={cn("group/timeline mx-1.5 min-h-control items-center", sliderClassName, className)}
    {...props}
  >
    <VideoPlayerPrimitive.TimeSlider.Chapters
      className="absolute inset-0"
      renderChapter={(chapterProps) => (
        <div
          {...chapterProps}
          data-slot="video-player-chapter"
          className="group/chapter absolute inset-0 flex items-center [--chapter-gap-end:1px] [--chapter-gap-start:1px] first:[--chapter-gap-start:0px] last:[--chapter-gap-end:0px]"
        >
          {/* Every layer spans the whole timeline, and the track shows its chapter's part. */}
          <VideoPlayerPrimitive.TimeSlider.Track
            data-slot="video-player-track"
            className="absolute inset-x-0 h-track bg-foreground/35 transition-transform duration-150 [clip-path:inset(0_calc(100%-var(--media-slider-chapter-end)+var(--chapter-gap-end))_0_calc(var(--media-slider-chapter-start)+var(--chapter-gap-start))_round_999px)] group-data-highlighted/chapter:scale-y-150 motion-reduce:transition-none"
          >
            <VideoPlayerPrimitive.TimeSlider.Buffer className="absolute inset-y-0 left-0 w-(--media-slider-buffer) bg-foreground/25" />
            <VideoPlayerPrimitive.TimeSlider.Fill
              data-slot="video-player-range"
              className="absolute inset-y-0 left-0 w-(--media-slider-fill) bg-selection group-data-dragging/timeline:w-(--media-slider-pointer)"
            />
          </VideoPlayerPrimitive.TimeSlider.Track>
        </div>
      )}
    />
    <VideoPlayerPrimitive.Markers
      className="pointer-events-none absolute inset-0"
      renderMarker={(markerProps) => (
        <div
          {...markerProps}
          data-slot="video-player-marker"
          className="absolute top-1/2 left-(--media-slider-marker-start) h-track w-(--media-slider-marker-width) min-w-1 -translate-y-1/2 rounded-full bg-warning data-point:-translate-x-1/2"
        />
      )}
    />
    <VideoPlayerPrimitive.TimeSlider.Thumb
      data-slot="video-player-thumb"
      className={cn(
        thumbClassName,
        "top-1/2 left-(--media-slider-fill) -translate-y-1/2 group-data-dragging/timeline:left-(--media-slider-pointer)",
      )}
    />
    <VideoPlayerPrimitive.TimeSlider.Preview
      data-slot="video-player-preview"
      className="bottom-full z-20 mb-1 opacity-0 transition-opacity duration-150 data-pointing:opacity-100 motion-reduce:transition-none"
    >
      <VideoPlayerPreviewCard thumbnails={thumbnails} />
    </VideoPlayerPrimitive.TimeSlider.Preview>
  </VideoPlayerPrimitive.TimeSlider.Root>
);

/** The row of controls under the timeline, in the order media controls keep in any language. */
const VideoPlayerControlBar = ({ className, ...props }: React.ComponentProps<"div">) => (
  <div
    data-slot="video-player-control-bar"
    dir="ltr"
    className={cn("flex min-w-0 items-center gap-1", className)}
    {...props}
  />
);

/** Pushes the controls after it to the end of the bar. */
const VideoPlayerSpacer = () => <div aria-hidden="true" className="flex-1" />;

const noHotkeys: readonly VideoPlayerHotkeyId[] = [];
const playHotkeys = ["videoPlayer.togglePaused", "videoPlayer.togglePausedAlt"] as const;
const backHotkeys = ["videoPlayer.seekBackward", "videoPlayer.seekBackwardAlt"] as const;
const forwardHotkeys = ["videoPlayer.seekForward", "videoPlayer.seekForwardAlt"] as const;
const muteHotkeys = ["videoPlayer.toggleMuted"] as const;
const captionsHotkeys = ["videoPlayer.toggleCaptions"] as const;
const pictureInPictureHotkeys = ["videoPlayer.togglePictureInPicture"] as const;
const fullscreenHotkeys = ["videoPlayer.toggleFullscreen"] as const;

/* The seek keys move ten seconds, so only a button that does the same carries them. */
const seekHotkeys = (seconds: number) => {
  if (Math.abs(seconds) !== 10) {
    return noHotkeys;
  }

  return seconds < 0 ? backHotkeys : forwardHotkeys;
};

/**
 * An icon button of the control bar, labelled by a tooltip. Give your own controls the same look
 * with it.
 */
const VideoPlayerButton = ({
  "aria-keyshortcuts": ariaKeyShortcuts,
  children,
  className,
  hotkeys = noHotkeys,
  icon,
  tooltip = true,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "className"> & {
  className?: string | undefined;
  /** The player's shortcuts that do the same as this button, announced with it. */
  hotkeys?: readonly VideoPlayerHotkeyId[];
  icon?: IconName;
  /** Turn off for a button that opens a popup of its own on hover. */
  tooltip?: boolean;
}) => {
  const { popupProps, portalContainer } = usePopup();
  const content = icon === undefined ? children : <Icon name={icon} />;

  return (
    <VideoPlayerShortcuts ids={hotkeys}>
      {(shortcuts) => {
        const buttonProps: React.ComponentProps<typeof Button> = {
          variant: "ghost",
          size: "icon-lg",
          ...props,
          className: cn(
            "hover:bg-foreground/20 data-hidden:hidden data-popup-open:bg-foreground/20",
            className,
          ),
          "aria-keyshortcuts": ariaKeyShortcuts ?? shortcuts,
        };

        return tooltip ? (
          <Tooltip>
            <TooltipTrigger render={<Button {...buttonProps} />}>{content}</TooltipTrigger>
            <TooltipContent container={portalContainer} {...popupProps}>
              {props["aria-label"]}
            </TooltipContent>
          </Tooltip>
        ) : (
          <Button {...buttonProps}>{content}</Button>
        );
      }}
    </VideoPlayerShortcuts>
  );
};

/** The class a caller gave one of Video.js's buttons. Their state callbacks are not used here. */
type ControlProps<TComponent extends React.ElementType> = Omit<
  React.ComponentProps<TComponent>,
  "className" | "render" | "children"
> & { className?: string };

const playIcon = ({ ended, paused }: { ended: boolean; paused: boolean }): IconName => {
  if (ended) {
    return "rotate-ccw";
  }

  return paused ? "play" : "pause";
};

const VideoPlayerPlayButton = ({
  className,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.PlayButton>) => (
  <VideoPlayerPrimitive.PlayButton
    render={(buttonProps, state) => (
      <VideoPlayerButton
        {...buttonProps}
        data-slot="video-player-play"
        hotkeys={playHotkeys}
        className={className}
        icon={playIcon(state)}
      />
    )}
    {...props}
  />
);

const seekIcon = (seconds: number): IconName => {
  const tenSeconds = Math.abs(seconds) === 10;

  if (seconds < 0) {
    return tenSeconds ? "go-backward-10-sec" : "rotate-ccw";
  }

  return tenSeconds ? "go-forward-10-sec" : "rotate-cw";
};

/** Jumps by `seconds`; a negative number goes back. */
const VideoPlayerSeekButton = ({
  className,
  seconds = 10,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.SeekButton>) => (
  <VideoPlayerPrimitive.SeekButton
    seconds={seconds}
    render={(buttonProps) => (
      <VideoPlayerButton
        {...buttonProps}
        data-slot="video-player-seek"
        hotkeys={seekHotkeys(seconds)}
        className={className}
        icon={seekIcon(seconds)}
      />
    )}
    {...props}
  />
);

const volumeIcon = ({ muted, volumeLevel }: { muted: boolean; volumeLevel: string }): IconName => {
  if (muted || volumeLevel === "off") {
    return "volume-off";
  }

  return volumeLevel === "low" ? "volume-low" : "volume-high";
};

const VideoPlayerMuteButton = ({
  className,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.MuteButton>) => (
  <VideoPlayerPrimitive.MuteButton
    render={(buttonProps, state) => (
      <VideoPlayerButton
        {...buttonProps}
        data-slot="video-player-mute"
        hotkeys={muteHotkeys}
        className={className}
        icon={volumeIcon(state)}
      />
    )}
    {...props}
  />
);

/**
 * The mute button, with an upright volume slider in a popup above it. The popup opens while the
 * pointer is on the button or after tabbing to it, and stays through a drag; pressing
 * the button only mutes. A touch screen gets the button alone, as does a device that sets volume
 * itself, such as an iPhone.
 */
const VideoPlayerVolume = ({
  className,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.MuteButton>) => {
  const label = useVolumeLabel();
  const adjustable = useVideoPlayer((state) => state.volumeAvailability === "available");
  const requestControlsLock = useVideoPlayer((state) => state.requestControlsLock);
  const { popupProps, portalContainer } = usePopup();
  const [open, setOpen] = React.useState(false);
  const dragging = React.useRef(false);
  const popup = React.useRef<HTMLDivElement>(null);

  // The controls stay while the popup is open. Unlike a menu's, it leaves the shortcuts working.
  React.useEffect(() => (open ? requestControlsLock() : undefined), [open, requestControlsLock]);

  if (!adjustable) {
    return <VideoPlayerMuteButton className={className} {...props} />;
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen, details) => {
        if (details.reason === "trigger-press" || (!nextOpen && dragging.current)) {
          details.cancel();

          return;
        }

        setOpen(nextOpen);
      }}
    >
      <VideoPlayerPrimitive.MuteButton
        render={(buttonProps, state) => (
          <PopoverTrigger
            {...buttonProps}
            openOnHover
            delay={0}
            closeDelay={150}
            // Tabbing onto the button opens the popup. Plain focus would also reopen it as
            // Escape hands focus back.
            onKeyUp={(event) => {
              if (event.key === "Tab") {
                setOpen(true);
              }
            }}
            render={
              <VideoPlayerButton
                data-slot="video-player-mute"
                hotkeys={muteHotkeys}
                className={className}
                icon={volumeIcon(state)}
                tooltip={false}
              />
            }
          />
        )}
        {...props}
      />
      <PopoverContent
        ref={popup}
        data-slot="video-player-volume"
        aria-label={label}
        side="top"
        initialFocus={false}
        container={portalContainer}
        className="w-auto items-center px-2 py-3"
        {...popupProps}
      >
        <VideoPlayerPrimitive.VolumeSlider.Root
          orientation="vertical"
          data-slot="video-player-volume-slider"
          className={cn(sliderClassName, "h-24 w-6 justify-center")}
          onDragStart={() => {
            dragging.current = true;
          }}
          onDragEnd={() => {
            dragging.current = false;

            // The pointer left during the drag, so nothing else will close the popup.
            if (popup.current?.matches(":hover") === false) {
              setOpen(false);
            }
          }}
        >
          <VideoPlayerPrimitive.VolumeSlider.Track className="relative h-full w-track overflow-hidden rounded-full bg-foreground/35">
            <VideoPlayerPrimitive.VolumeSlider.Fill className="absolute inset-x-0 bottom-0 h-(--media-slider-fill) bg-selection" />
          </VideoPlayerPrimitive.VolumeSlider.Track>
          <VideoPlayerPrimitive.VolumeSlider.Thumb
            className={cn(thumbClassName, "bottom-(--media-slider-fill) left-1/2 translate-y-1/2")}
          />
        </VideoPlayerPrimitive.VolumeSlider.Root>
      </PopoverContent>
    </Popover>
  );
};

/** The playback position, and the duration in a wide enough player. */
const VideoPlayerTime = ({ className }: { className?: string }) => (
  <VideoPlayerPrimitive.Time.Group
    data-slot="video-player-time"
    className={cn("flex items-center gap-1 px-1 text-metadata tabular-nums", className)}
  >
    <VideoPlayerPrimitive.Time.Value type="current" />
    <VideoPlayerPrimitive.Time.Separator className="hidden text-muted-foreground @sm/video-player:inline" />
    <VideoPlayerPrimitive.Time.Value
      type="duration"
      className="hidden text-muted-foreground @sm/video-player:inline"
    />
  </VideoPlayerPrimitive.Time.Group>
);

/** The name of the chapter that is playing, in a wide enough player. */
const VideoPlayerChapterTitle = ({ className, ...props }: React.ComponentProps<"span">) => {
  const chapter = useCurrentChapter();

  return chapter === "" ? null : (
    <span
      data-slot="video-player-chapter-title"
      dir="auto"
      className={cn(
        "hidden min-w-0 truncate px-1 text-metadata text-muted-foreground @lg/video-player:block",
        className,
      )}
      {...props}
    >
      {chapter}
    </span>
  );
};

/** Shows or hides captions. It renders nothing for a video without them. */
const VideoPlayerCaptionsButton = ({
  className,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.CaptionsButton>) => (
  <VideoPlayerPrimitive.CaptionsButton
    render={(buttonProps) => (
      <VideoPlayerButton
        {...buttonProps}
        data-slot="video-player-captions"
        hotkeys={captionsHotkeys}
        className={cn("data-active:bg-foreground/20", className)}
        icon="closed-caption"
      />
    )}
    {...props}
  />
);

const VideoPlayerPictureInPictureButton = ({
  className,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.PiPButton>) => (
  <VideoPlayerPrimitive.PiPButton
    render={(buttonProps, state) => (
      <VideoPlayerButton
        {...buttonProps}
        data-slot="video-player-picture-in-picture"
        hotkeys={pictureInPictureHotkeys}
        className={className}
        icon={state.pip ? "picture-in-picture-exit" : "picture-in-picture-on"}
      />
    )}
    {...props}
  />
);

const VideoPlayerFullscreenButton = ({
  className,
  ...props
}: ControlProps<typeof VideoPlayerPrimitive.FullscreenButton>) => (
  <VideoPlayerPrimitive.FullscreenButton
    render={(buttonProps, state) => (
      <VideoPlayerButton
        {...buttonProps}
        data-slot="video-player-fullscreen"
        hotkeys={fullscreenHotkeys}
        className={className}
        icon={state.fullscreen ? "arrow-shrink-01" : "arrow-expand-01"}
      />
    )}
    {...props}
  />
);

// Settings

/** The settings the video offers: each is a list to pick one value from. */
const useSettings = () => {
  const captions = useCaptionsOptions();
  const audio = useAudioTrackOptions();
  const speed = usePlaybackRateOptions();
  const quality = useQualityOptions();

  return Object.entries({ audio, captions, quality, speed }).flatMap(([key, setting]) =>
    setting === null || setting.hidden || setting.disabled ? [] : [{ key, ...setting }],
  );
};

/**
 * One menu for captions, audio track, speed and quality. Each opens in place and lists only what
 * the video offers.
 */
const VideoPlayerSettings = ({
  className,
  label,
}: {
  className?: string;
  /** The button's name. Defaults to "Settings" in the player's language. */
  label?: string;
}) => {
  const defaultLabel = useSettingsLabel();
  const settings = useSettings();
  const [open, setOpen] = React.useState(false);
  const [level, setLevel] = React.useState<string[]>([]);
  const { popupProps, portalContainer } = usePopup(open);

  if (settings.length === 0) {
    return null;
  }

  const items: CascaderNode[] = settings.map((setting) => ({
    children: setting.options.map((option) => ({
      disabled: option.disabled,
      label: option.label,
      value: `${setting.key}:${option.value}`,
    })),
    description: setting.selectedLabel,
    label: setting.label,
    value: setting.key,
  }));

  // Each setting has its own value, so the cascader holds the one of the open setting.
  const current = settings.find((setting) => setting.key === level[0]);

  return (
    <Cascader
      items={items}
      open={open}
      onOpenChange={setOpen}
      level={level}
      onLevelChange={setLevel}
      revealSelected={false}
      value={current === undefined ? null : `${current.key}:${current.value}`}
      onValueChange={(value) => {
        if (value !== null) {
          current?.setValue(value.slice(current.key.length + 1));
        }
      }}
    >
      <CascaderTrigger
        render={
          <VideoPlayerButton
            aria-label={label ?? defaultLabel}
            className={className}
            icon="settings-01"
          />
        }
      />
      <CascaderContent
        align="end"
        side="top"
        container={portalContainer}
        className="w-56 **:data-[slot=cascader-branch-count]:hidden"
        {...popupProps}
      >
        <CascaderList />
      </CascaderContent>
    </Cascader>
  );
};

// Layout

/** Every part in its usual place: put it in a `VideoPlayerContainer` after the video. */
const VideoPlayerDefaultLayout = ({ thumbnails }: Pick<VideoPlayerTimelineProps, "thumbnails">) => (
  <>
    <VideoPlayerBuffering />
    <VideoPlayerError />
    <VideoPlayerControls>
      <VideoPlayerTimeline thumbnails={thumbnails} />
      <VideoPlayerControlBar>
        <VideoPlayerPlayButton />
        <VideoPlayerSeekButton seconds={-10} className="hidden @md/video-player:inline-flex" />
        <VideoPlayerSeekButton seconds={10} className="hidden @md/video-player:inline-flex" />
        <VideoPlayerTime />
        <VideoPlayerChapterTitle />
        <VideoPlayerSpacer />
        <VideoPlayerVolume />
        <VideoPlayerCaptionsButton />
        <VideoPlayerSettings />
        <VideoPlayerPictureInPictureButton className="hidden @sm/video-player:inline-flex" />
        <VideoPlayerFullscreenButton />
      </VideoPlayerControlBar>
    </VideoPlayerControls>
  </>
);

export {
  VideoPlayer,
  VideoPlayerHlsVideo,
  VideoPlayerBuffering,
  VideoPlayerButton,
  VideoPlayerCaptionsButton,
  VideoPlayerChapterTitle,
  VideoPlayerContainer,
  VideoPlayerControlBar,
  VideoPlayerControls,
  VideoPlayerDefaultLayout,
  VideoPlayerError,
  VideoPlayerFullscreenButton,
  VideoPlayerMuteButton,
  VideoPlayerPictureInPictureButton,
  VideoPlayerPlayButton,
  VideoPlayerSeekButton,
  VideoPlayerSettings,
  VideoPlayerSpacer,
  VideoPlayerTime,
  VideoPlayerTimeline,
  VideoPlayerVideo,
  VideoPlayerVolume,
};

export type { VideoPlayerContainerProps, VideoPlayerTimelineProps };

export {
  I18nProvider as VideoPlayerI18nProvider,
  useCurrentChapter,
  useVideoPlayer,
  useVideoPlayerHotkeyOptions,
  useVideoPlayerOverlay,
  videoPlayerHotkeys,
} from "@erbium-ui/react/video-player";

export type {
  ThumbnailImage,
  VideoPlayerChapter,
  VideoPlayerHotkeyId,
  VideoPlayerMarker,
} from "@erbium-ui/react/video-player";

export type { HlsVideoProps as VideoPlayerHlsVideoProps } from "@erbium-ui/react/video-player/hls";
