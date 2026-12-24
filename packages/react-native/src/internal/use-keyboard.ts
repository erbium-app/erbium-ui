import * as React from "react";
import { Keyboard, Platform } from "react-native";
import type { KeyboardEvent } from "react-native";

/**
 * The top edge of the on-screen keyboard in window coordinates, or `null` while it is hidden.
 * iOS reports it before the keyboard moves; Android only once it has.
 */
const useKeyboardTop = (): number | null => {
  const [top, setTop] = React.useState<number | null>(() =>
    Keyboard.isVisible() ? (Keyboard.metrics()?.screenY ?? null) : null
  );

  React.useEffect(() => {
    const isApple = Platform.OS === "ios";

    const subscriptions = [
      Keyboard.addListener(
        isApple ? "keyboardWillShow" : "keyboardDidShow",
        (event: KeyboardEvent) => {
          setTop(event.endCoordinates.screenY);
        }
      ),
      Keyboard.addListener(
        isApple ? "keyboardWillHide" : "keyboardDidHide",
        () => {
          setTop(null);
        }
      ),
    ];

    return () => {
      for (const subscription of subscriptions) {
        subscription.remove();
      }
    };
  }, []);

  return top;
};

export { useKeyboardTop };
