import { EventType } from "@tanstack/ai";
import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import * as Effect from "effect/Effect";
import { useRef } from "react";

import { firstPrompt } from "@/chat/schema";
import { agentTools } from "@/chat/tools";
import { Composer } from "@/components/composer";
import { useContinuation } from "@/components/continuation";
import { Transcript } from "@/components/transcript";
import { callApi } from "@/http/client";

// Stop also ends the run on the server; a reload or a dropped connection doesn't.
const connection = fetchServerSentEvents("/api/chat", {
  cancelUrl: "/api/chat/cancel",
});

const Chat = () => {
  const { chatId } = Route.useParams();
  const router = useRouter();
  const continuedPrompt = useContinuation(chatId);
  const continued = continuedPrompt !== null;
  const pending = useRef<(() => void) | null>(null);

  // The server keeps the transcript. `useChat` loads it as it mounts, with any run still going,
  // and follows that run. Reloading the chat list afterwards moves this chat up the sidebar.
  const { messages, sendMessage, status, stop, error, isHydrating, isLoading } =
    useChat({
      connection,
      // Shows the carried prompt until the saved transcript replaces it.
      initialMessages: continued ? [firstPrompt(chatId, continuedPrompt)] : [],
      // The run log emits RUN_STARTED after persistence saves the prompt.
      onChunk: (chunk) => {
        if (chunk.type === EventType.RUN_STARTED && chunk.threadId === chatId) {
          pending.current?.();
        }
      },
      onFinish: () => {
        void router.invalidate();
      },
      persistence: true,
      threadId: chatId,
      tools: agentTools,
    });

  // Until the transcript arrives and any run is rejoined, the chat is still working.
  const catchingUp = (isHydrating || isLoading) && status === "ready";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Transcript
        threadId={chatId}
        messages={messages}
        status={catchingUp ? "submitted" : status}
        error={error?.message}
      />
      <div className="mx-auto w-full max-w-3xl px-6 pb-6">
        <Composer
          key={chatId}
          // It arrived from the new-chat page: keep typing, without a second sweep.
          autoFocus={continued}
          beam={!continued}
          busy={isLoading || status === "submitted" || status === "streaming"}
          // A send now would discard the transcript still loading.
          blocked={isHydrating}
          onStop={stop}
          onSubmit={async (prompt) => {
            // oxlint-disable-next-line promise/avoid-new -- bridge the run-start callback on ES2023, which lacks Promise.withResolvers.
            const receipt = new Promise<void>((resolve) => {
              pending.current = resolve;
            });

            // A stopped or failed stream can resolve without ever starting.
            await Promise.race([
              receipt,
              sendMessage(prompt).then(() => {
                throw new Error("Missing prompt acknowledgement");
              }),
            ]).finally(() => {
              pending.current = null;
            });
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
