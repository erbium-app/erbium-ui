import { useContainer } from "@videojs/react";
import * as React from "react";

import { missingContext } from "../internal/dom";
import { useVideoPlayer } from "./player";

interface OverlayContextValue {
  /** Whether a popup of the player is open, which pauses its shortcuts and gestures. */
  suspended: boolean;
  /** Pauses shortcuts and gestures until the returned function is called. */
  suspend: () => () => void;
}

const OverlayContext = React.createContext<OverlayContextValue | null>(null);

/** The root's count of open popups, as the context value it shares. */
const useOverlayState = (): OverlayContextValue => {
  const [suspensions, setSuspensions] = React.useState(0);

  const suspend = React.useCallback(() => {
    setSuspensions((count) => count + 1);

    return () => {
      setSuspensions((count) => count - 1);
    };
  }, []);

  return React.useMemo(
    () => ({ suspend, suspended: suspensions > 0 }),
    [suspend, suspensions]
  );
};

const useOverlayContext = (part: string) =>
  React.use(OverlayContext) ?? missingContext(part, "<VideoPlayer.Root>");

const keepFocus = (event: React.PointerEvent) => {
  event.stopPropagation();
};

/**
 * Follows the pointer until the returned function is called, which runs `release` once the pointer
 * is up. A press outside a popup closes it before the pointer lifts, and the player must not take
 * that same press for a tap.
 */
const releaseAfterPress = (release: () => void) => {
  let pressed = false;
  const following = new AbortController();

  const follow = (type: "pointerdown" | "pointerup" | "pointercancel") => {
    window.addEventListener(
      type,
      () => {
        pressed = type === "pointerdown";
      },
      { capture: true, signal: following.signal }
    );
  };

  follow("pointerdown");
  follow("pointerup");
  follow("pointercancel");

  return () => {
    following.abort();

    if (!pressed) {
      release();

      return;
    }

    const lifted = new AbortController();

    const lift = () => {
      lifted.abort();
      release();
    };

    // On the way back up, so the player's gestures have already ignored this release.
    window.addEventListener("pointerup", lift, { signal: lifted.signal });
    window.addEventListener("pointercancel", lift, { signal: lifted.signal });
  };
};

interface VideoPlayerOverlay {
  /**
   * Where to portal a popup. Fullscreen shows only the player's container, so popups go inside
   * it there. `undefined` otherwise, which keeps the popup library's default.
   */
  portalContainer: HTMLElement | undefined;
  /**
   * Spread onto the popup. The container takes focus when a pointer is released inside it, which
   * would pull focus out of an open popup.
   */
  popupProps: { onPointerUp: (event: React.PointerEvent) => void };
}

/**
 * Connects a menu, popover or tooltip to the player. While `open` is true the controls stay
 * visible and the player's shortcuts and gestures pause, so keys and clicks belong to the popup.
 */
const useVideoPlayerOverlay = (open = false): VideoPlayerOverlay => {
  const { suspend } = useOverlayContext("useVideoPlayerOverlay");
  const container = useContainer();
  const isFullscreen = useVideoPlayer((state) => state.isFullscreen);

  const requestControlsLock = useVideoPlayer(
    (state) => state.requestControlsLock
  );

  React.useEffect(() => {
    const releases = open ? [suspend(), requestControlsLock()] : [];

    return releaseAfterPress(() => {
      for (const release of releases) {
        release();
      }
    });
  }, [open, requestControlsLock, suspend]);

  return {
    popupProps: { onPointerUp: keepFocus },
    portalContainer: isFullscreen && container !== null ? container : undefined,
  };
};

export {
  OverlayContext,
  useOverlayContext,
  useOverlayState,
  useVideoPlayerOverlay,
};

export type { VideoPlayerOverlay };
