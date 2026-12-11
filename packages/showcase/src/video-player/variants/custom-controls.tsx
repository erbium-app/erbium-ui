import {
  VideoPlayer,
  VideoPlayerBuffering,
  VideoPlayerContainer,
  VideoPlayerControlBar,
  VideoPlayerControls,
  VideoPlayerError,
  VideoPlayerFullscreenButton,
  VideoPlayerMuteButton,
  VideoPlayerPlayButton,
  VideoPlayerSpacer,
  VideoPlayerTime,
  VideoPlayerTimeline,
  VideoPlayerVideo,
} from "@erbium/ui/blocks/video-player";

import { clipVideo } from "#video-player/examples/sources";

/* A small player for a short clip, such as one an assistant made. */
export default function VideoPlayerCustomControlsExample() {
  return (
    <VideoPlayer title={clipVideo.title}>
      <VideoPlayerContainer className="max-w-sm">
        <VideoPlayerVideo src={clipVideo.src} poster={clipVideo.poster} loop />
        <VideoPlayerBuffering />
        <VideoPlayerError />
        <VideoPlayerControls>
          <VideoPlayerTimeline />
          <VideoPlayerControlBar>
            <VideoPlayerPlayButton />
            <VideoPlayerTime />
            <VideoPlayerSpacer />
            <VideoPlayerMuteButton />
            <VideoPlayerFullscreenButton />
          </VideoPlayerControlBar>
        </VideoPlayerControls>
      </VideoPlayerContainer>
    </VideoPlayer>
  );
}
