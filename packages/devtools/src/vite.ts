import { devtools } from "@tanstack/devtools-vite";

/**
 * Adds `data-tsd-source` to elements and opens those locations in VS Code, on the dev server.
 * The overlay that uses them is in `./feedback`. Its other features are off.
 */
export const sourceInspector = () =>
  devtools({
    consolePiping: { enabled: false },
    enhancedLogs: { enabled: false },
    eventBusConfig: { enabled: false },
    logging: false,
  });
