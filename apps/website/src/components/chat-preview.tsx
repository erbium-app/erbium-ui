import { CardTitle } from "@erbium/ui/components/card";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { Spinner } from "@erbium/ui/components/spinner";
import { Suspense, use } from "react";

import type { AgentMessage } from "@/chat/tools";
import { TranscriptTurns } from "@/components/transcript";
import { callApi } from "@/http/client";

interface PreviewedChat {
  id: string;
  title: string;
  /** Milliseconds since the epoch; a finished run moves it, so the preview loads again. */
  updatedAt: number;
}

type Thread =
  | { messages: readonly AgentMessage[]; error?: never }
  | { messages?: never; error: string };

const isSavedThread = (
  value: unknown
): value is { messages: readonly AgentMessage[] } =>
  typeof value === "object" &&
  value !== null &&
  "messages" in value &&
  Array.isArray(value.messages);

/*
 * Each version of a chat's saved transcript, fetched once, so hovering a chat again shows it at
 * once. The request is where `useChat` loads a chat, without joining a run still going. It never
 * rejects: a failure resolves to the message the card shows.
 */
const threads = new Map<string, Promise<Thread>>();

// oxlint-disable-next-line typescript/promise-function-async -- `use` needs the cached promise itself; an async function would wrap it in a new one on every render.
const loadThread = (chat: PreviewedChat): Promise<Thread> => {
  const key = `${chat.id}:${chat.updatedAt}`;
  const cached = threads.get(key);

  if (cached) {
    return cached;
  }

  const thread = callApi((api) =>
    api.agent.load({ query: { threadId: chat.id } })
  )
    .then((saved): Thread =>
      isSavedThread(saved)
        ? { messages: saved.messages }
        : { error: "This chat couldn't be read." }
    )
    .catch((): Thread => {
      // Leave nothing cached, so the next preview tries again.
      threads.delete(key);

      return { error: "This chat couldn't load." };
    });

  threads.set(key, thread);

  return thread;
};

const Turns = ({ thread }: { thread: Promise<Thread> }) => {
  const { messages, error } = use(thread);

  if (messages === undefined) {
    return <p className="text-metadata text-muted-foreground">{error}</p>;
  }

  return <TranscriptTurns messages={messages} status="ready" targets={false} />;
};

/**
 * A chat's whole transcript in the sidebar's preview card, opened at its end. It loads as the card
 * opens; the title is known, so only the turns wait, behind a spinner. It keeps no place of its
 * own: the chat opens where the reader left it, not where they looked in the preview.
 */
export const ChatPreview = ({ chat }: { chat: PreviewedChat }) => {
  const thread = loadThread(chat);

  return (
    <>
      <div className="p-panel-sm pb-0">
        <CardTitle className="truncate">{chat.title}</CardTitle>
      </div>
      <MessageScrollerProvider defaultScrollPosition="end">
        <MessageScroller className="flex-1">
          <MessageScrollerViewport aria-label={`Preview of ${chat.title}`}>
            <MessageScrollerContent className="gap-group p-panel-sm">
              <Suspense
                fallback={
                  <div className="flex flex-1 items-center justify-center">
                    <Spinner aria-label="Loading chat" />
                  </div>
                }
              >
                <Turns thread={thread} />
              </Suspense>
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </MessageScrollerProvider>
    </>
  );
};
