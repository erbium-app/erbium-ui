import { createPlayer, videoFeatures } from "@videojs/react";
import type { CreatePlayerResult, VideoPlayerStore } from "@videojs/react";

type VideoPlayerApi = CreatePlayerResult<VideoPlayerStore>;

const player: VideoPlayerApi = createPlayer({ features: videoFeatures });

/**
 * Reads the surrounding player. With a selector, the component renders again only when the
 * selected value changes; without one it returns the store, for calling actions in handlers.
 */
const useVideoPlayer: VideoPlayerApi["usePlayer"] = player.usePlayer;

export { player, useVideoPlayer };
