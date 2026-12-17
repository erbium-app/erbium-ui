import { Skeleton } from "@erbium/ui/components/skeleton";

import { useChatTitle } from "@/components/chat-list";
import type { SidebarChat } from "@/components/chat-list";

/** A chat's title, or the space it will stream into. */
export const ChatTitle = ({ chat }: { chat: SidebarChat }) => {
  const title = useChatTitle(chat);

  if (title !== "") {
    return title;
  }

  return (
    <>
      <span className="sr-only">Untitled chat</span>
      <Skeleton aria-hidden="true" className="h-3 w-32" />
    </>
  );
};
