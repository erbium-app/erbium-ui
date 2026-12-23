import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/w/$workspaceSlug/_chat/")({
  staticData: { crumb: "New chat" },
});
