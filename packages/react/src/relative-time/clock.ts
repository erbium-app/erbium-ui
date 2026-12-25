import { createClock } from "@erbium/core/relative-time/live";

/** Calls `notify` whenever the time `getDue` returns arrives. Returns the way to stop. */
const subscribeClock = createClock((catchUp) => {
  // Timers are throttled in a hidden tab and pause while a device sleeps.
  const onVisibilityChange = () => {
    if (document.visibilityState === "visible") {
      catchUp();
    }
  };

  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
});

export { subscribeClock };
