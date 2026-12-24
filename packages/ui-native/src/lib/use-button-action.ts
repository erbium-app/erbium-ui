import * as React from "react";
import type { GestureResponderEvent } from "react-native";

/** The phase of a button's action. */
type ButtonState = "idle" | "loading" | "success" | "error";

interface ButtonActionOptions {
  /** How long an error shows before the button returns to idle, in milliseconds. @default 3000 */
  errorDuration?: number | undefined;
  /** Receives the reason a returned promise rejected. Without it the reason is thrown globally. */
  // oxlint-disable-next-line anti-slop/no-unknown-parameters -- the rejection goes back to the caller unchanged.
  onActionError?: ((reason: unknown) => void) | undefined;
  /**
   * Runs the action. Return its promise and the button shows loading, then success or error, in
   * place of its label.
   */
  // oxlint-disable-next-line anti-slop/no-unknown-returns -- any handler is accepted; the button only checks whether the result is a promise.
  onPress?: ((event: GestureResponderEvent) => unknown) | undefined;
  /** Called with each phase change, and with `"idle"` once a result has shown long enough. */
  onStateChange?: ((state: ButtonState) => void) | undefined;
  /** The phase, for an action whose owner lives above the button, such as a form. */
  state?: ButtonState | undefined;
  /** How long success shows before the button returns to idle, in milliseconds. @default 1500 */
  successDuration?: number | undefined;
}

/** Runs a press and follows the promise it returns. Presses meanwhile are ignored. */
const useButtonAction = ({
  errorDuration = 3000,
  onActionError,
  onPress,
  onStateChange,
  state: controlled,
  successDuration = 1500,
}: ButtonActionOptions) => {
  const [own, setOwn] = React.useState<ButtonState>("idle");
  const state = controlled ?? own;
  // Held from the press until its promise settles, before React has rendered again.
  const running = React.useRef(false);
  const latest = React.useRef({ onActionError, onStateChange });
  const resets = controlled === undefined || onStateChange !== undefined;

  React.useEffect(() => {
    latest.current = { onActionError, onStateChange };
  });

  const change = React.useCallback((next: ButtonState) => {
    setOwn(next);
    latest.current.onStateChange?.(next);
  }, []);

  React.useEffect(() => {
    if (!resets || (state !== "success" && state !== "error")) {
      return;
    }

    const timer = setTimeout(
      () => {
        change("idle");
      },
      state === "success" ? successDuration : errorDuration
    );

    return () => {
      clearTimeout(timer);
    };
  }, [change, errorDuration, resets, state, successDuration]);

  const follow = async (operation: Promise<unknown>) => {
    let next: ButtonState = "success";

    try {
      await operation;
    } catch (error) {
      next = "error";

      const report = latest.current.onActionError;

      if (report === undefined) {
        // Outside this handler, so the app's error reporting sees it.
        setTimeout(() => {
          throw error;
        }, 0);
      } else {
        report(error);
      }
    }

    running.current = false;

    if (controlled === undefined) {
      change(next);
    }
  };

  const locked =
    state === "loading" || (controlled === undefined && state === "success");

  return {
    press: (event: GestureResponderEvent) => {
      if (locked || running.current) {
        return;
      }

      const operation = onPress?.(event);

      if (operation instanceof Promise) {
        running.current = controlled === undefined;

        if (controlled === undefined) {
          change("loading");
        }

        void follow(operation);
      }
    },
    locked,
    state,
  };
};

export { useButtonAction };

export type { ButtonActionOptions, ButtonState };
