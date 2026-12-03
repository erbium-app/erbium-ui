import type { ResponseStatus } from "@erbium/ui/blocks/streaming-response";
import { TableOfContentsRoot } from "@erbium/ui/components/table-of-contents";
import type { TableOfContentsEntry } from "@erbium/ui/components/table-of-contents";
import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import * as Effect from "effect/Effect";
import { useEffect, useEffectEvent, useState } from "react";

import type { Chat as ChatSchema } from "@/chat/schema";
import { agentTools } from "@/chat/tools";
import type { AgentMessage } from "@/chat/tools";
import { Composer } from "@/components/composer";
import {
  PromptOutline,
  promptTarget,
  promptTitle,
} from "@/components/prompt-outline";
import { PromptTurn, ReplyTurn, Transcript } from "@/components/transcript";
import type { TranscriptItem } from "@/components/transcript";
import { callApi } from "@/http/client";

// A run outlives its request, so a reload rejoins it. Stop also ends it on the server.
const connection = fetchServerSentEvents("/api/chat", {
  cancelUrl: "/api/chat/cancel",
});

/** A prompt and the agent's messages that answer it. */
interface Turn {
  prompt: AgentMessage;
  replies: AgentMessage[];
}

const turnsOf = (messages: readonly AgentMessage[]) => {
  const turns: Turn[] = [];

  for (const message of messages) {
    if (message.role === "user") {
      turns.push({ prompt: message, replies: [] });
    } else if (message.role === "assistant") {
      turns.at(-1)?.replies.push(message);
    }
  }

  return turns;
};

const textOf = (message: AgentMessage) =>
  message.parts
    .flatMap((part) => (part.type === "text" ? [part.content] : []))
    .join("");

const Chat = ({ chat }: { chat: typeof ChatSchema.Type }) => {
  const router = useRouter();
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);

  // The server keeps the transcript: `useChat` loads the thread from `/api/chat` as it mounts.
  // The server saves the run; reloading the chat afterwards moves it up the sidebar.
  const { messages, sendMessage, status, stop, error } = useChat({
    connection,
    onFinish: () => {
      void router.invalidate();
    },
    persistence: true,
    threadId: chat.id,
    tools: agentTools,
  });

  const busy = status === "submitted" || status === "streaming";

  // A new chat arrives with its first prompt unsent. The send waits a task, so it reaches the
  // client `useChat` keeps: a remount detaches the client and would cancel a run started first.
  const sendFirstPrompt = useEffectEvent(() => {
    if (chat.pendingPrompt !== undefined) {
      void sendMessage(chat.pendingPrompt);
    }
  });

  useEffect(() => {
    const timer = setTimeout(sendFirstPrompt, 0);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  const turns = turnsOf(messages);
  const items: TranscriptItem[] = [];

  // Each question in the transcript is an entry in its outline.
  const questions: TableOfContentsEntry[] = [];

  for (const [index, { prompt, replies }] of turns.entries()) {
    const last = index === turns.length - 1;
    const text = textOf(prompt);
    const parts = replies.flatMap((reply) => reply.parts);

    items.push({
      anchor: true,
      content: <PromptTurn>{text}</PromptTurn>,
      id: prompt.id,
      targetId: promptTarget(prompt.id),
    });
    questions.push({ id: promptTarget(prompt.id), title: promptTitle(text) });

    // The chat's status belongs to its last reply; earlier replies are done.
    const replyStatus: ResponseStatus = last ? status : "ready";

    // The reply's row is keyed by its prompt, so the waiting row and the reply that replaces it
    // are one row, however many messages the agent's run adds.
    if (parts.length > 0 || replyStatus !== "ready") {
      items.push({
        anchor: false,
        content: (
          <ReplyTurn
            parts={parts}
            status={replyStatus}
            error={error?.message}
          />
        ),
        id: `${prompt.id}-reply`,
      });
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TableOfContentsRoot
        contentRoot={viewport}
        items={questions}
        scrollRoot={viewport}
      >
        <Transcript items={items} viewportRef={setViewport}>
          <PromptOutline />
        </Transcript>
      </TableOfContentsRoot>
      <div className="mx-auto w-full max-w-3xl px-6 pb-6">
        <Composer
          busy={busy}
          onStop={stop}
          onSubmit={(prompt) => {
            void sendMessage(prompt);
          }}
        />
      </div>
    </div>
  );
};

const ChatPage = () => {
  const { chat } = Route.useLoaderData();

  // Each chat has its own `useChat`.
  return <Chat key={chat.id} chat={chat} />;
};

export const Route = createFileRoute("/_app/chats/$chatId")({
  component: ChatPage,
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
});
