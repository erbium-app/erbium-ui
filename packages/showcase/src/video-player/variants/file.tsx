import {
  VideoPlayer,
  VideoPlayerContainer,
  VideoPlayerDefaultLayout,
  VideoPlayerVideo,
} from "@erbium/ui/blocks/video-player";

import { clipVideo } from "#video-player/examples/sources";

export default function VideoPlayerFileExample() {
  return (
    <VideoPlayer title={clipVideo.title}>
      <VideoPlayerContainer className="max-w-2xl">
        <VideoPlayerVideo src={clipVideo.src} poster={clipVideo.poster} />
        <VideoPlayerDefaultLayout />
      </VideoPlayerContainer>
    </VideoPlayer>
  );
}
