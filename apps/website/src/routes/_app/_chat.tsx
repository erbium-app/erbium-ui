import { createFileRoute } from "@tanstack/react-router";

import { ChatLayout } from "@/components/chat-surface";

// Both chat pages share this surface, so the composer stays mounted when a first send gives the
// chat its URL.
export const Route = createFileRoute("/_app/_chat")({
  component: ChatLayout,
});
