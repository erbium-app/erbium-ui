import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/_chat/")({
  staticData: { crumb: "New chat" },
});
