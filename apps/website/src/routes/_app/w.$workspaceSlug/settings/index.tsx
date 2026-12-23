import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/w/$workspaceSlug/settings/")({
  loader: ({ params }) => {
    throw redirect({
      params: { workspaceSlug: params.workspaceSlug },
      replace: true,
      to: "/w/$workspaceSlug/settings/general",
    });
  },
});
