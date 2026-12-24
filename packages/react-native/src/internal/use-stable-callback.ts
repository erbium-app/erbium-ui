import * as React from "react";

/**
 * A callback that keeps one identity and always runs the latest version, so listeners and timers
 * never act on state from an earlier render.
 */
const useStableCallback = <TArgs extends unknown[], TResult>(
  callback: (...args: TArgs) => TResult
): ((...args: TArgs) => TResult) => {
  const latest = React.useRef(callback);

  React.useInsertionEffect(() => {
    latest.current = callback;
  });

  return React.useCallback((...args: TArgs) => latest.current(...args), []);
};

export { useStableCallback };
