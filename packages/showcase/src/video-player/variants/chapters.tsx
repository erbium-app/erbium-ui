import {
  useCurrentChapter,
  useVideoPlayer,
  VideoPlayer,
  VideoPlayerContainer,
  VideoPlayerDefaultLayout,
  VideoPlayerVideo,
} from "@erbium/ui/blocks/video-player";
import { Button } from "@erbium/ui/components/button";

import { clipVideo } from "#video-player/examples/sources";

const chapters = [
  { startTime: 0, title: "Opening" },
  { startTime: 8, title: "The walk" },
  { startTime: 17, title: "Finale" },
];

const markers = [{ startTime: 5 }, { endTime: 23, startTime: 20 }];

/* Outside the video, but inside `VideoPlayer`, so it reads and drives the same player. */
const ChapterList = () => {
  const current = useCurrentChapter();
  const seek = useVideoPlayer((state) => state.seek);

  return (
    <ol className="flex flex-col gap-tight">
      {chapters.map((chapter) => (
        <li key={chapter.startTime}>
          <Button
            variant={chapter.title === current ? "secondary" : "ghost"}
            size="sm"
            className="w-full justify-start"
            aria-current={chapter.title === current ? "true" : undefined}
            onClick={() => {
              void seek(chapter.startTime);
            }}
          >
            {chapter.title}
          </Button>
        </li>
      ))}
    </ol>
  );
};

export default function VideoPlayerChaptersExample() {
  return (
    <VideoPlayer chapters={chapters} markers={markers} title={clipVideo.title}>
      <div className="flex w-full max-w-2xl flex-col gap-related">
        <VideoPlayerContainer>
          <VideoPlayerVideo src={clipVideo.src} poster={clipVideo.poster} />
          <VideoPlayerDefaultLayout />
        </VideoPlayerContainer>
        <ChapterList />
      </div>
    </VideoPlayer>
  );
}
