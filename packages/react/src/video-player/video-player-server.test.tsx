// @vitest-environment node
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { VideoPlayer } from "./index";

describe("VideoPlayer on the server", () => {
  it("renders the video and its controls", () => {
    const markup = renderToString(
      <VideoPlayer.Root chapters={[{ startTime: 0, title: "Intro" }]}>
        <VideoPlayer.Container>
          <VideoPlayer.Video src="/video.mp4" />
          <VideoPlayer.Hotkeys />
          <VideoPlayer.Gestures />
          <VideoPlayer.PlayButton />
          <VideoPlayer.TimeSlider.Root>
            <VideoPlayer.TimeSlider.Thumb />
          </VideoPlayer.TimeSlider.Root>
        </VideoPlayer.Container>
      </VideoPlayer.Root>,
    );

    expect(markup).toContain('src="/video.mp4"');
    expect(markup).toContain('aria-label="Play"');
    expect(markup).toContain('role="slider"');
  });
});
