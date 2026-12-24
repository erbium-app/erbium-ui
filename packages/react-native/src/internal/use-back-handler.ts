import * as React from "react";
import { BackHandler } from "react-native";

import { useStableCallback } from "./use-stable-callback";

/**
 * Gives an open overlay the Android back button, so back closes it instead of leaving the screen.
 * React Native asks the newest listener first, so nested overlays close from the inside out.
 */
const useBackHandler = (active: boolean, onBack: () => void) => {
  const handle = useStableCallback(onBack);

  React.useEffect(() => {
    if (!active) {
      return;
    }

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        handle();

        return true;
      }
    );

    return () => {
      subscription.remove();
    };
  }, [active, handle]);
};

export { useBackHandler };
