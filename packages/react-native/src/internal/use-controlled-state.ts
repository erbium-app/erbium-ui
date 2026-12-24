import * as React from "react";
import type { GestureResponderEvent } from "react-native";

import { createChangeDetails } from "./change-details";
import type { ChangeDetails } from "./change-details";
import { useStableCallback } from "./use-stable-callback";

interface ControlledStateOptions<TValue, TReason extends string> {
  /** The consumer's value. `undefined` leaves the state to the primitive. */
  value: TValue | undefined;
  defaultValue: TValue | (() => TValue);
  onChange:
    | ((value: TValue, details: ChangeDetails<TReason>) => void)
    | undefined;
}

type RequestChange<TValue, TReason extends string> = (
  next: TValue,
  reason: TReason,
  event?: GestureResponderEvent
) => boolean;

/**
 * State a consumer may own. A request reports the next value, and changes the uncontrolled copy
 * unless the callback cancels it. The copy also follows requests made while controlled, and takes
 * over if control is released. Returns whether the request stood.
 */
const useControlledState = <TValue, TReason extends string>({
  defaultValue,
  onChange,
  value: controlled,
}: ControlledStateOptions<TValue, TReason>): [
  TValue,
  RequestChange<TValue, TReason>,
] => {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  // oxlint-disable-next-line typescript/prefer-nullish-coalescing -- `null` is a value a control can hold.
  const value = controlled === undefined ? uncontrolled : controlled;

  const request = useStableCallback(
    (next: TValue, reason: TReason, event?: GestureResponderEvent) => {
      if (Object.is(next, value)) {
        return true;
      }

      const details = createChangeDetails(reason, event);
      onChange?.(next, details);

      if (details.isCanceled) {
        return false;
      }

      setUncontrolled(() => next);

      return true;
    }
  );

  return [value, request];
};

export { useControlledState };

export type { RequestChange };
