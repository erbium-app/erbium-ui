import { createFileRoute, getRouteApi, Outlet } from "@tanstack/react-router";

import { ChatLayout } from "@/components/chat-surface";
import { ChatWorkspace } from "@/components/chat-workspace";
import { useChatWorkspace } from "@/components/chat-workspace-handle";

const appRoute = getRouteApi("/_app");

/*
 * Both chat pages share this surface. Wide screens show chats as tabs in panes; phones, the server
 * render and hydration show the URL's chat alone, where the composer stays mounted when a first
 * send gives the chat its URL.
 */
const ChatPages = () => {
  const { chats } = appRoute.useLoaderData();
  const handle = useChatWorkspace();

  if (handle?.tabbed !== true) {
    return <ChatLayout />;
  }

  return (
    <>
      <ChatWorkspace chats={chats} workspaceRef={handle.workspaceRef} />
      <Outlet />
    </>
  );
};

export const Route = createFileRoute("/_app/_chat")({
  component: ChatPages,
});
