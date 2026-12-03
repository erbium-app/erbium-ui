import { useTextStream } from "@erbium/ui/blocks/streaming-response";
import { TableOfContentsRoot } from "@erbium/ui/components/table-of-contents";
import type { TableOfContentsEntry } from "@erbium/ui/components/table-of-contents";
import { createFileRoute, notFound, useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useState } from "react";

import { getChat } from "@/chat/chats";
import { replyIdFor } from "@/chat/schema";
import type { ChatRequestBody } from "@/chat/schema";
import type { Chat as ChatData } from "@/chat/types";
import { Composer } from "@/components/composer";
import {
  PromptOutline,
  promptTarget,
  promptTitle,
} from "@/components/prompt-outline";
import { PromptTurn, ReplyTurn, Transcript } from "@/components/transcript";
import type { TranscriptItem } from "@/components/transcript";

/**
 * The turn in flight: its prompt, if it added one, the id its reply is saved under, and how many
 * messages were saved before it. The live copy renders under the saved messages' ids, so when the
 * saved turn replaces it, the transcript keeps the same rows instead of mounting new ones.
 */
interface LiveTurn {
  prompt?: { content: string; id: string };
  replyId: string;
  savedCount: number;
}

const openReply = async (request: ChatRequestBody, signal: AbortSignal) => {
  const response = await fetch("/api/chat", {
    body: JSON.stringify(request),
    headers: { "Content-Type": "application/json" },
    method: "POST",
    signal,
  });

  if (!response.ok || response.body === null) {
    throw new Error(
      (await response.text()) || "The agent could not reply. Try again."
    );
  }

  return response.body;
};

const Chat = ({ chat }: { chat: ChatData }) => {
  const router = useRouter();
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);

  // A new chat arrives with its first prompt saved and unanswered.
  const lastMessage = chat.messages.at(-1);
  const unanswered = lastMessage?.role === "user";

  const [live, setLive] = useState<LiveTurn | null>(() =>
    lastMessage?.role === "user"
      ? {
          replyId: replyIdFor(lastMessage.id),
          savedCount: chat.messages.length,
        }
      : null
  );

  // The server saved the turn, stopped or not. Reloading the chat retires the live copy: it
  // shows only until the saved turn arrives, so no frame goes without either.
  const reply = useTextStream({
    onFinish: () => {
      void router.invalidate();
    },
  });

  const busy = reply.status === "pending" || reply.status === "streaming";

  const stream = async (prompt?: LiveTurn["prompt"]) => {
    await reply.start(
      async (signal) => await openReply({ chatId: chat.id, prompt }, signal)
    );
  };

  const send = (content: string) => {
    const prompt = { content, id: crypto.randomUUID() };

    setLive({
      prompt,
      replyId: replyIdFor(prompt.id),
      savedCount: chat.messages.length,
    });
    void stream(prompt);
  };

  const answerFirstPrompt = useEffectEvent(() => {
    void stream();
  });

  // `useTextStream` aborts the request when the page unmounts or a new reply starts, so the
  // effect cannot leak a request or answer twice.
  useEffect(() => {
    if (unanswered) {
      answerFirstPrompt();
    }
  }, [unanswered]);

  // The server saves the reply as it streams. While it streams, the live copy shows it, so a
  // reload of the chat in the meantime shows only the messages saved before the turn.
  const showLive =
    live !== null && (busy || chat.messages.length === live.savedCount);

  const saved =
    showLive && busy ? chat.messages.slice(0, live.savedCount) : chat.messages;

  // Each question in the transcript is an entry in its outline.
  const questions: TableOfContentsEntry[] = saved.flatMap((message) =>
    message.role === "user"
      ? [{ id: promptTarget(message.id), title: promptTitle(message.content) }]
      : []
  );

  const items: TranscriptItem[] = saved.map((message) =>
    message.role === "user"
      ? {
          anchor: true,
          content: <PromptTurn>{message.content}</PromptTurn>,
          id: message.id,
          targetId: promptTarget(message.id),
        }
      : {
          anchor: false,
          content: <ReplyTurn text={message.content} />,
          id: message.id,
        }
  );

  // Until the saved chat catches up, the turn in flight shows from local state.
  if (showLive) {
    if (live?.prompt !== undefined) {
      items.push({
        anchor: true,
        content: <PromptTurn>{live.prompt.content}</PromptTurn>,
        id: live.prompt.id,
        targetId: promptTarget(live.prompt.id),
      });
      questions.push({
        id: promptTarget(live.prompt.id),
        title: promptTitle(live.prompt.content),
      });
    }

    items.push({
      anchor: false,
      content: (
        <ReplyTurn
          text={reply.text}
          status={reply.status}
          error={reply.error?.message}
        />
      ),
      id: live.replyId,
    });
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
          onStop={() => {
            reply.stop();
          }}
          onSubmit={send}
        />
      </div>
    </div>
  );
};

const ChatPage = () => {
  const { chat } = Route.useLoaderData();

  // A new chat starts from empty local state.
  return <Chat key={chat.id} chat={chat} />;
};

export const Route = createFileRoute("/_app/chats/$chatId")({
  component: ChatPage,
  // Returning `crumb` names the route in the shell's breadcrumbs.
  loader: async ({ params }) => {
    const chat = await getChat({ data: { id: params.chatId } });

    if (chat === null) {
      // oxlint-disable-next-line typescript/only-throw-error
      throw notFound();
    }

    return { chat, crumb: chat.title };
  },
});
