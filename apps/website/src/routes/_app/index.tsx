import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Composer } from "@/components/composer";
import { callApi } from "@/http/client";

const NewChat = () => {
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-section p-6">
      <h1 className="text-title text-balance">What should the agent do?</h1>
      <Composer
        receiveSelection
        autoFocus
        onSubmit={async (prompt) => {
          const { id } = await callApi((api) =>
            api.chats.start({ payload: { prompt } })
          );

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
