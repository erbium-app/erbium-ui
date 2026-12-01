import {
  VideoPlayer,
  VideoPlayerContainer,
  VideoPlayerDefaultLayout,
  VideoPlayerHlsVideo,
} from "@erbium/ui/blocks/video-player";

import { trailerVideo } from "./sources";

export default function VideoPlayerExample() {
  return (
    <VideoPlayer poster={trailerVideo.poster} title={trailerVideo.title}>
      <VideoPlayerContainer className="max-w-2xl">
        <VideoPlayerHlsVideo
          src={trailerVideo.src}
          poster={trailerVideo.poster}
          crossOrigin="anonymous"
        >
          <track
            kind="metadata"
            label="thumbnails"
            src={trailerVideo.thumbnails}
            default
          />
        </VideoPlayerHlsVideo>
        <VideoPlayerDefaultLayout />
      </VideoPlayerContainer>
    </VideoPlayer>
  );
}
