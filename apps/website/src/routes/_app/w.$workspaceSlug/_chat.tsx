import { createFileRoute, useLoaderData } from "@tanstack/react-router";

import { ChatLayout } from "@/components/chat-surface";

const WorkspaceChat = () => {
  const { account } = useLoaderData({ from: "/_app" });
  const { workspace } = useLoaderData({ from: "/_app/w/$workspaceSlug" });

  return <ChatLayout userId={account.user.id} workspaceId={workspace.id} />;
};

// Both chat pages share this surface, so the composer stays mounted when a first send gives the
// chat its URL.
export const Route = createFileRoute("/_app/w/$workspaceSlug/_chat")({
  component: WorkspaceChat,
});
