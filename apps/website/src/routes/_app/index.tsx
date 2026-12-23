import {
  createFileRoute,
  notFound,
  redirect,
  rootRouteId,
} from "@tanstack/react-router";

import { callApi } from "@/http/client";
import { readLastWorkspace } from "@/shell/sidebar-cookies";

// "/" opens the workspace last visited, or the first one the user belongs to.
export const Route = createFileRoute("/_app/")({
  loader: async () => {
    const account = await callApi((api) => api.account.me());
    const last = readLastWorkspace();

    const workspace =
      account.workspaces.find((item) => item.slug === last) ??
      account.workspaces[0];

    if (workspace === undefined) {
      throw notFound({ routeId: rootRouteId });
    }

    throw redirect({
      params: { workspaceSlug: workspace.slug },
      replace: true,
      to: "/w/$workspaceSlug",
    });
  },
});
