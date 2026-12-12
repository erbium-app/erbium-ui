import { useMediaQuery } from "@base-ui/react/unstable-use-media-query";

import { REDUCED_MOTION_QUERY } from "./core";

/** Follows the system setting. False on the server and during hydration. */
export const useReducedMotion = () => useMediaQuery(REDUCED_MOTION_QUERY, {});

export { prefersReducedMotion } from "./core";
