import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  VideoPlayer,
  VideoPlayerContainer,
  VideoPlayerDefaultLayout,
  VideoPlayerHlsVideo,
} from "@erbium/ui/blocks/video-player";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@erbium/ui/components/segmented-control";
import { useState } from "react";

import { trailerVideo } from "#video-player/examples/sources";

const videos = [
  trailerVideo,
  {
    poster:
      "https://image.mux.com/lhnU49l1VGi3zrTAZhDm9LUUxSjpaPW9BL4jY25Kwo4/thumbnail.webp",
    src: "https://stream.mux.com/lhnU49l1VGi3zrTAZhDm9LUUxSjpaPW9BL4jY25Kwo4.m3u8",
    title: "Dancer",
  },
];

export default function VideoPlayerChangingVideosExample() {
  const [src, setSrc] = useState(trailerVideo.src);
  const video = videos.find((entry) => entry.src === src) ?? trailerVideo;

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-related">
      <SegmentedControl
        aria-label="Video"
        render={
          <RadioGroup
            value={src}
            onValueChange={(value: string) => {
              setSrc(value);
            }}
          />
        }
      >
        {videos.map((entry) => (
          <SegmentedControlItem
            key={entry.src}
            render={<Radio.Root value={entry.src} />}
          >
            {entry.title}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      {/* One player: a new `src` loads in place, and volume and speed stay. */}
      <VideoPlayer title={video.title}>
        <VideoPlayerContainer>
          <VideoPlayerHlsVideo src={video.src} poster={video.poster} />
          <VideoPlayerDefaultLayout />
        </VideoPlayerContainer>
      </VideoPlayer>
    </div>
  );
}
