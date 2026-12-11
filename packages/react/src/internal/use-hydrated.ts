import * as React from "react";

const subscribeNever = () => () => {
  // Nothing to unsubscribe: whether this render hydrates never changes.
};

/** True for a render on the client, false on the server and while hydrating its HTML. */
const useHydrated = () =>
  React.useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  );

export { useHydrated };
