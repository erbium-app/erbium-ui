import type { IconName } from "./index.js";

/**
 * The `<symbol>` markup of every icon. It is the whole set as text, so import it only where a
 * sprite file cannot reach, such as a library that draws inside its own shadow root.
 */
export declare const iconSymbols: Readonly<Record<IconName, string>>;
