import { createRouter } from "@tanstack/react-router";

import { DocPageError } from "./components/doc-page-state";
import { routeTree } from "./routeTree.gen";

const minute = 60 * 1000;

export const getRouter = () =>
  createRouter({
    routeTree,
    defaultErrorComponent: DocPageError,
    defaultGcTime: 30 * minute,
    defaultPreload: "intent",
    defaultPreloadStaleTime: Number.POSITIVE_INFINITY,
    defaultStaleTime: Number.POSITIVE_INFINITY,
    scrollRestoration: true,
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
