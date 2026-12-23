import { Dialog } from "@base-ui/react/dialog";
import {
  defineAppHotkeys,
  findAppHotkeyConflicts,
  getHotkeyManager,
  HotkeysProvider,
} from "@tanstack/react-hotkeys";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vite-plus/test";

import {
  useCurrentChapter,
  useTextTracks,
  useVideoPlayerOverlay,
  VideoPlayer,
  videoPlayerHotkeys,
  VideoPlayerShortcuts,
} from "./index";
import type { VideoPlayerChapter } from "./index";

const chapters: VideoPlayerChapter[] = [
  { startTime: 0, title: "Intro" },
  { startTime: 10, title: "Demo" },
];

const CurrentChapter = () => <p data-testid="chapter">{useCurrentChapter()}</p>;

const TrackKinds = () => (
  <p data-testid="tracks">
    {useTextTracks()
      .map((track) => track.kind)
      .join(" ")}
  </p>
);

const Popup = ({ open }: { open: boolean }) => {
  useVideoPlayerOverlay(open);

  return null;
};

const Player = ({ popupOpen = false }: { popupOpen?: boolean }) => (
  <VideoPlayer.Root chapters={chapters} markers={[{ startTime: 4 }]}>
    <VideoPlayer.Container data-testid="container">
      <VideoPlayer.Video data-testid="video" src="/video.mp4" />
      <VideoPlayer.Hotkeys />
      <Popup open={popupOpen} />
    </VideoPlayer.Container>
    <CurrentChapter />
    <TrackKinds />
  </VideoPlayer.Root>
);

/** Moves the media's clock the way a browser reports it: new values, then an event. */
const playTo = async (video: HTMLElement, time: number) => {
  Object.defineProperties(video, {
    currentTime: { configurable: true, value: time },
    duration: { configurable: true, value: 30 },
  });

  // The store tells its subscribers in a microtask.
  await act(async () => {
    fireEvent(video, new Event("durationchange"));
    fireEvent(video, new Event("timeupdate"));
    await Promise.resolve();
  });
};

describe("video player", () => {
  beforeAll(() => {
    // jsdom lists media tracks as plain objects that cannot be listened to, which stops the
    // player from attaching. Empty lists are what a browser reports for a video with no tracks.
    for (const name of ["audioTracks", "videoTracks", "textTracks"]) {
      Object.defineProperty(HTMLMediaElement.prototype, name, {
        configurable: true,
        get: () =>
          Object.assign(new EventTarget(), {
            length: 0,
            [Symbol.iterator]: [][Symbol.iterator],
          }),
      });
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adds the root's chapters and markers as tracks", async () => {
    render(<Player />);

    await waitFor(() => {
      expect(screen.getByTestId("tracks").textContent).toBe(
        "chapters metadata"
      );
    });
  });

  it("names the chapter at the playback position", async () => {
    render(<Player />);
    const video = screen.getByTestId("video");

    await playTo(video, 3);

    expect(screen.getByTestId("chapter").textContent).toBe("Intro");

    await playTo(video, 12);

    expect(screen.getByTestId("chapter").textContent).toBe("Demo");
  });

  it("pauses its shortcuts while a popup is open", () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue();

    const { rerender } = render(<Player popupOpen />);

    fireEvent.keyDown(screen.getByTestId("container"), { key: "k" });

    expect(play).not.toHaveBeenCalled();

    rerender(<Player />);
    fireEvent.keyDown(screen.getByTestId("container"), { key: "k" });

    expect(play).toHaveBeenCalledOnce();
  });

  it("stays paused until the press that closed a popup is released", () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue();

    const { rerender } = render(<Player popupOpen />);
    const container = screen.getByTestId("container");

    fireEvent.pointerDown(document.body);
    rerender(<Player />);
    fireEvent.keyDown(container, { key: "k" });

    expect(play).not.toHaveBeenCalled();

    fireEvent.pointerUp(document.body);
    fireEvent.keyDown(container, { key: "k" });

    expect(play).toHaveBeenCalledOnce();
  });

  it("registers its shortcuts, with names, on the container", () => {
    const { unmount } = render(<Player />);

    const registrations = [...getHotkeyManager().registrations.state.values()];

    expect(registrations).toHaveLength(Object.keys(videoPlayerHotkeys).length);
    expect(
      registrations.every(
        (entry) => entry.target === screen.getByTestId("container")
      )
    ).toBeTruthy();
    expect(registrations.map((entry) => entry.options.meta?.name)).toContain(
      "Play or pause"
    );

    unmount();

    expect(getHotkeyManager().registrations.state.size).toBe(0);
  });

  it("declares no conflicting shortcuts on any platform", () => {
    expect(findAppHotkeyConflicts(videoPlayerHotkeys)).toStrictEqual([]);
  });

  it("leaves Space to a focused button", () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue();

    render(
      <VideoPlayer.Root>
        <VideoPlayer.Container>
          <VideoPlayer.Video src="/video.mp4" />
          <VideoPlayer.Hotkeys />
          <button type="button">Other</button>
        </VideoPlayer.Container>
      </VideoPlayer.Root>
    );

    fireEvent.keyDown(screen.getByRole("button", { name: "Other" }), {
      code: "Space",
      key: " ",
    });

    expect(play).not.toHaveBeenCalled();
  });

  it("uses the app's hotkey in place of its own, with the user's change", () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue();

    const appHotkeys = defineAppHotkeys(videoPlayerHotkeys);

    render(
      <HotkeysProvider
        appHotkeys={appHotkeys}
        customHotkeys={{ "videoPlayer.togglePausedAlt": "P" }}
      >
        <VideoPlayer.Root>
          <VideoPlayer.Container data-testid="container">
            <VideoPlayer.Video src="/video.mp4" />
            <VideoPlayer.Hotkeys />
            <VideoPlayerShortcuts ids={["videoPlayer.togglePausedAlt"]}>
              {(shortcuts) => <p data-testid="shortcuts">{shortcuts}</p>}
            </VideoPlayerShortcuts>
          </VideoPlayer.Container>
        </VideoPlayer.Root>
      </HotkeysProvider>
    );

    fireEvent.keyDown(screen.getByTestId("container"), { key: "k" });

    expect(play).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByTestId("container"), { key: "p" });

    expect(play).toHaveBeenCalledOnce();
    expect(screen.getByTestId("shortcuts").textContent).toBe("P");
  });

  it("fires a redeclared toggle once for each press", () => {
    const appHotkeys = defineAppHotkeys({
      ...videoPlayerHotkeys,
      "videoPlayer.toggleMuted": { hotkey: "U" },
    });

    render(
      <HotkeysProvider appHotkeys={appHotkeys}>
        <Player />
      </HotkeysProvider>
    );

    const redeclared = [
      ...getHotkeyManager().registrations.state.values(),
    ].find((entry) => entry.hotkey === "U");

    expect(redeclared?.options).toMatchObject({ requireReset: true });
  });

  it("keeps its arrow keys inside a dialog", () => {
    render(
      <Dialog.Root open>
        <Dialog.Portal>
          <Dialog.Popup>
            <Player />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    );

    fireEvent.keyDown(screen.getByTestId("container"), { key: "ArrowUp" });

    const volumeUp = [...getHotkeyManager().registrations.state.values()].find(
      (entry) => entry.options.meta?.name === "Volume up"
    );

    expect(volumeUp?.triggerCount).toBe(1);
  });

  it("raises when the overlay hook has no player", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Popup open />)).toThrow("<VideoPlayer.Root>");
  });
});
