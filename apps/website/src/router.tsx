import { createRouter } from "@tanstack/react-router";

import { ErrorStatus, PendingStatus } from "./components/route-status";
import { routeTree } from "./routeTree.gen";

export const getRouter = () =>
  createRouter({
    routeTree,
    defaultErrorComponent: ErrorStatus,
    defaultPendingComponent: PendingStatus,
    defaultPreload: "intent",
    scrollRestoration: true,
    // Only the shell's content region scrolls, so a new page starts at its top.
    scrollToTopSelectors: ['[data-slot="app-shell-content"]'],
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
