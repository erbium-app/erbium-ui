import type { SessionView } from "@erbium-ui/react/session";
import { CardTitle } from "@erbium/ui/components/card";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerViewport,
} from "@erbium/ui/components/message-scroller";
import { Spinner } from "@erbium/ui/components/spinner";
import { useParams, useRouter } from "@tanstack/react-router";
import { Suspense, use } from "react";

import { isSaved, resolveFile } from "@/chat/tools";
import { TranscriptTurns } from "@/components/transcript";
import { callApi } from "@/http/client";

interface PreviewedChat {
  id: string;
  title: string;
  /** Milliseconds since the epoch; a finished run moves it, so the preview loads again. */
  updatedAt: number;
}

type Thread =
  | { view: SessionView; error?: never }
  | { view?: never; error: string };

/*
 * Each version of a chat's saved transcript, fetched once, so hovering a chat again shows it at
 * once. The request loads a chat's transcript, without joining a run still going. It never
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
      isSaved(saved)
        ? { view: saved.view }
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
  const router = useRouter();
  const { workspaceSlug } = useParams({ strict: false });
  const { view, error } = use(thread);

  if (view === undefined) {
    return <p className="text-metadata text-muted-foreground">{error}</p>;
  }

  return (
    <TranscriptTurns
      view={view}
      resolveFile={resolveFile}
      openSession={(id) => {
        if (workspaceSlug !== undefined) {
          void router.navigate({
            to: "/w/$workspaceSlug/chats/$chatId",
            params: { workspaceSlug, chatId: id },
            hash:
              view.children.find((child) => child.childId === id)?.notice
                ?.turnId ?? "",
          });
        }
      }}
      targets={false}
      actions={false}
    />
  );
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
      <MessageScroller defaultScrollPosition="end" className="flex-1">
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
    </>
  );
};
