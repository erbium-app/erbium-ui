import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import * as Effect from "effect/Effect";

import { agentTools } from "@/chat/tools";
import { Composer } from "@/components/composer";
import { Transcript } from "@/components/transcript";
import { callApi } from "@/http/client";

// Stop also ends the run on the server; a reload or a dropped connection doesn't.
const connection = fetchServerSentEvents("/api/chat", {
  cancelUrl: "/api/chat/cancel",
});

const Chat = () => {
  const { chatId } = Route.useParams();
  const router = useRouter();

  // The server keeps the transcript. `useChat` loads it as it mounts, with any run still going,
  // and follows that run. Reloading the chat list afterwards moves this chat up the sidebar.
  const { messages, sendMessage, status, stop, error } = useChat({
    connection,
    onFinish: () => {
      void router.invalidate();
    },
    persistence: true,
    threadId: chatId,
    tools: agentTools,
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Transcript
        threadId={chatId}
        messages={messages}
        status={status}
        error={error?.message}
      />
      <div className="mx-auto w-full max-w-3xl px-6 pb-6">
        <Composer
          key={chatId}
          busy={status === "submitted" || status === "streaming"}
          onStop={stop}
          onSubmit={(prompt) => {
            void sendMessage(prompt);
          }}
        />
      </div>
    </div>
  );
};

export const Route = createFileRoute("/_app/chats/$chatId")({
  component: Chat,
  // Returning `crumb` names the route in the shell's breadcrumbs.
  loader: async ({ params }) => {
    const chat = await callApi((api) =>
      api.chats
        .find({ params: { id: params.chatId } })
        .pipe(Effect.catchTag("NotFound", () => Effect.succeed(null)))
    );

    if (chat === null) {
      // oxlint-disable-next-line typescript/only-throw-error
      throw notFound();
    }

    return { chat, crumb: chat.title };
  },
  // Each chat mounts afresh, so it gets its own `useChat`.
  remountDeps: ({ params }) => params.chatId,
});
