import * as React from "react";
import { AccessibilityInfo } from "react-native";

import type { ViewElement } from "./elements";

const focus = (view: ViewElement | null) => {
  if (view !== null) {
    AccessibilityInfo.sendAccessibilityEvent(view, "focus");
  }
};

/**
 * Moves a screen reader into an overlay when it mounts and back to what opened it when it goes.
 * Both wait a frame: a view that was just added, or was hidden until now, cannot take focus yet.
 */
const useAccessibilityFocusScope = (
  popup: React.RefObject<ViewElement | null>,
  returnTo: React.RefObject<ViewElement | null>
) => {
  React.useEffect(() => {
    const entering = requestAnimationFrame(() => {
      focus(popup.current);
    });

    return () => {
      cancelAnimationFrame(entering);
      requestAnimationFrame(() => {
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the trigger as it is when the overlay has gone, not when it opened.
        focus(returnTo.current);
      });
    };
  }, [popup, returnTo]);
};

export { useAccessibilityFocusScope };
