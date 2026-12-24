import type { GestureResponderEvent } from "react-native";

/**
 * What a change callback receives besides the new value: why it changed, the touch behind it, and
 * a way to reject it. The same shape as `@erbium-ui/react` and Base UI.
 */
interface ChangeDetails<TReason extends string> {
  /** What caused the change. */
  reason: TReason;
  /** The touch behind the change, when there is one. */
  event: GestureResponderEvent | undefined;
  /** Rejects the change: the primitive keeps its current state. */
  cancel: () => void;
  /** Whether a callback called `cancel()`. */
  readonly isCanceled: boolean;
}

const createChangeDetails = <TReason extends string>(
  reason: TReason,
  event?: GestureResponderEvent
): ChangeDetails<TReason> => {
  let canceled = false;

  return {
    cancel: () => {
      canceled = true;
    },
    get isCanceled() {
      return canceled;
    },
    event,
    reason,
  };
};

export { createChangeDetails };

export type { ChangeDetails };
