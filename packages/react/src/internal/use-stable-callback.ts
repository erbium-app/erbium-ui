import * as React from "react";

/**
 * A function with a stable identity that always runs the latest `handler`. Unlike an Effect
 * Event it may be called from event handlers and passed to other components; it must not be
 * called during render.
 */
const useStableCallback = <Args extends unknown[], Result>(
  handler: (...args: Args) => Result
): ((...args: Args) => Result) => {
  const latest = React.useRef(handler);

  React.useInsertionEffect(() => {
    latest.current = handler;
  });

  return React.useCallback((...args: Args) => latest.current(...args), []);
};

export { useStableCallback };
