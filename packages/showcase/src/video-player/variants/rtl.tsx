import {
  VideoPlayer,
  VideoPlayerContainer,
  VideoPlayerDefaultLayout,
  VideoPlayerI18nProvider,
  VideoPlayerVideo,
} from "@erbium/ui/blocks/video-player";
import { DirectionProvider } from "@erbium/ui/components/direction";

import { clipVideo } from "#video-player/examples/sources";

const chapters = [
  { startTime: 0, title: "آغاز" },
  { startTime: 6, title: "ادامه" },
];

export default function VideoPlayerRtlExample() {
  return (
    // Menus and tooltips follow the app's direction. The timeline stays left to right, as time does.
    <DirectionProvider direction="rtl">
      <div dir="rtl" lang="fa" className="w-full max-w-2xl">
        <VideoPlayerI18nProvider locale="fa">
          <VideoPlayer chapters={chapters} title="ویدیوی نمونه">
            <VideoPlayerContainer>
              <VideoPlayerVideo src={clipVideo.src} poster={clipVideo.poster} />
              <VideoPlayerDefaultLayout />
            </VideoPlayerContainer>
          </VideoPlayer>
        </VideoPlayerI18nProvider>
      </div>
    </DirectionProvider>
  );
}
