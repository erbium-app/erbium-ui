import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { startChat } from "@/chat/chats";
import { Composer } from "@/components/composer";

const NewChat = () => {
  const start = useServerFn(startChat);
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-section p-6">
      <h1 className="text-title text-balance">What should the agent do?</h1>
      <Composer
        autoFocus
        onSubmit={async (prompt) => {
          const { id } = await start({ data: { prompt } });
          await navigate({ params: { chatId: id }, to: "/chats/$chatId" });
        }}
      />
    </div>
  );
};

export const Route = createFileRoute("/_app/")({
  component: NewChat,
  staticData: { crumb: "New chat" },
});
