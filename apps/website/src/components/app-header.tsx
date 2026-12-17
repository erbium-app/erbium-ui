import { AppShellBreadcrumbs } from "@erbium/ui/blocks/app-shell";
import { Breadcrumb } from "@erbium/ui/components/breadcrumb";
import { useParams } from "@tanstack/react-router";

import { useChatTitle } from "@/components/chat-list";
import type { ListedChat } from "@/components/chat-list";
import { ChatTitle } from "@/components/chat-title";

const noAncestors = [] as const;

const ChatCrumb = ({ chat }: { chat: ListedChat }) => {
  const title = useChatTitle(chat);

  return title === "" ? (
    <div className="min-w-0 flex-1">
      <ChatTitle chat={chat} />
    </div>
  ) : (
    <Breadcrumb
      items={noAncestors}
      currentPage={title}
      className="min-w-0 flex-1"
    />
  );
};

/** The header's trail. A chat is named by its title, which may still be streaming in. */
export const AppHeader = ({ chats }: { chats: readonly ListedChat[] }) => {
  const { chatId } = useParams({ strict: false });

  if (chatId === undefined) {
    return <AppShellBreadcrumbs />;
  }

  const chat = chats.find((listed) => listed.id === chatId);

  return chat === undefined ? null : <ChatCrumb chat={chat} />;
};
