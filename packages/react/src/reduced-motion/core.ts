export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Read the preference when an interaction starts, optionally in the element's own window. */
export const prefersReducedMotion = (
  view: Window | null | undefined = globalThis.window
) => view?.matchMedia?.(REDUCED_MOTION_QUERY).matches === true;
