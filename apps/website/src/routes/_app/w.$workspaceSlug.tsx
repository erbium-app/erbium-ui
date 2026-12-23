import {
  createFileRoute,
  notFound,
  Outlet,
  rootRouteId,
} from "@tanstack/react-router";
import * as Effect from "effect/Effect";
import { useEffect } from "react";

import { callApi } from "@/http/client";
import { saveLastWorkspace } from "@/shell/sidebar-cookies";

const WorkspaceLayout = () => {
  const { workspace } = Route.useLoaderData();

  useEffect(() => {
    saveLastWorkspace(workspace.slug);
  }, [workspace.slug]);

  return <Outlet />;
};

export const Route = createFileRoute("/_app/w/$workspaceSlug")({
  component: WorkspaceLayout,
  loader: async ({ params }) => {
    const workspace = await callApi((api) =>
      api.workspaces
        .find({ params: { slug: params.workspaceSlug } })
        .pipe(Effect.catchTag("NotFound", () => Effect.succeed(null)))
    );

    if (workspace === null) {
      throw notFound({ routeId: rootRouteId });
    }

    const chats = await callApi((api) =>
      api.chats.list({ params: { workspaceSlug: workspace.slug } })
    );

    return { crumb: workspace.name, chats, workspace };
  },
});
