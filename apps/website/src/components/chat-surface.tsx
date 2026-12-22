import { useComposerQueue } from "@erbium-ui/react/composer";
import type {
  ComposerIntent,
  ComposerMessage,
} from "@erbium-ui/react/composer";
import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";
import {
  createLightboxHandle,
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  useActiveLightbox,
} from "@erbium/ui/blocks/lightbox";
import { EventType } from "@tanstack/ai";
import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import {
  Outlet,
  useParams,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { agentTools } from "@/chat/tools";
import { newChatDraft, useChatDraft } from "@/components/chat-drafts";
import { settleChat, startChat } from "@/components/chat-list";
import { queueOf } from "@/components/chat-queue";
import { useChatStash } from "@/components/chat-stash";
import {
  Composer,
  ComposerPanel,
  steerPrompt,
  toPrompt,
} from "@/components/composer";
import { ComposerStarters } from "@/components/composer-starters";
import {
  generatedImagesOf,
  imageReference,
  resolveImages,
  sentDrafts,
  Transcript,
} from "@/components/transcript";

// Stop also ends the run on the server; a reload or a dropped connection doesn't.
const connection = fetchServerSentEvents("/api/chat", {
  cancelUrl: "/api/chat/cancel",
});

/*
 * The composer's move between the middle of a new chat and its dock. `capture` notes where it is
 * before the change; it then travels from there.
 */
const useGlide = (docked: boolean) => {
  const ref = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const start = from.current;
    from.current = null;

    if (
      !element ||
      start === null ||
      !("animate" in element) ||
      prefersReducedMotion()
    ) {
      return;
    }

    const distance = start - element.getBoundingClientRect().top;

    element.animate(
      [{ translate: `0 ${String(distance)}px` }, { translate: "0 0" }],
      // The `--ease-ui-drawer` curve.
      { duration: 450, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
    );
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the change to move for, though the effect reads only refs.
  }, [docked]);

  const capture = () => {
    from.current = ref.current?.getBoundingClientRect().top ?? null;
  };

  return { ref, capture };
};

interface ChatSurfaceProps {
  threadId: string;
  /** No URL names this chat yet: it gets one once its first run starts. */
  draft: boolean;
  /** Whether a new chat's composer takes focus as it mounts. */
  autoFocus?: boolean;
  /** What the unsent prompt is stored under. Defaults to the chat's id. */
  draftKey?: string;
  onSend: () => void;
}

/**
 * One chat: its transcript over the composer, or the composer alone in the middle before the
 * first message. `useChat` sends, loads and rejoins; the server keeps the transcript.
 */
const ChatSurface = ({
  threadId,
  draft,
  autoFocus = true,
  draftKey = threadId,
  onSend,
}: ChatSurfaceProps) => {
  const router = useRouter();
  const queue = useMemo(() => queueOf(threadId), [threadId]);
  const stash = useChatStash(threadId, draftKey);
  const pending = useRef<(() => void) | null>(null);
  const mounted = useRef(true);
  // The last prompt never started: the composer or the queue holds it and says so.
  const [unsent, setUnsent] = useState(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const {
    messages,
    reload,
    sendMessage,
    setMessages,
    status,
    stop,
    error: runError,
    isHydrating,
    isLoading,
  } = useChat({
    connection,
    threadId,
    // The run log emits RUN_STARTED after persistence saves the prompt.
    onChunk: (chunk) => {
      if (chunk.type === EventType.RUN_STARTED && chunk.threadId === threadId) {
        pending.current?.();
      }
    },
    onError: () => {
      // Follow-ups were written for a reply that never came.
      queue.pause();
    },
    onFinish: () => {
      // Moves this chat up the sidebar and picks up its title.
      void router.invalidate();
    },
    persistence: true,
    tools: agentTools,
  });

  const empty = draft && messages.length === 0;
  const { ref, capture } = useGlide(!empty);

  // Until the transcript arrives and any run is rejoined, the chat is still working.
  const catchingUp = (isHydrating || isLoading) && status === "ready";

  const settledStatus = unsent && status === "error" ? "ready" : status;
  const shownStatus = catchingUp ? "submitted" : settledStatus;

  const send = async (prompt: ComposerMessage<unknown>) => {
    // oxlint-disable-next-line promise/avoid-new -- bridge the run-start callback on ES2023, which lacks Promise.withResolvers.
    const receipt = new Promise<void>((resolve) => {
      pending.current = resolve;
    });

    // A stopped or failed stream can resolve without ever starting.
    await Promise.race([
      receipt,
      sendMessage(toPrompt(prompt)).then(() => {
        throw new Error("Missing prompt acknowledgement");
      }),
    ]).finally(() => {
      pending.current = null;
    });
  };

  const sendNext = async (prompt: ComposerMessage<unknown>) => {
    setUnsent(false);

    try {
      await send(prompt);
    } catch (error) {
      if (mounted.current) {
        setUnsent(true);
        setMessages([...messages]);
      }

      throw error;
    }
  };

  const sendFirst = async (prompt: ComposerMessage<unknown>) => {
    const { __TSR_key: place } = router.history.location.state;
    onSend();
    // The sidebar holds its place at once; the server lists it with its first run.
    startChat(threadId);
    capture();

    try {
      await send(prompt);
    } catch (error) {
      if (mounted.current) {
        // Nothing started: back to the middle, with the draft still in the composer.
        capture();
        setMessages([]);
      } else {
        // Left before the run reported in, though the server may have it.
        await router.invalidate();
      }

      settleChat(threadId);

      throw error;
    }

    // Lists the chat, untitled, which starts its title streaming in.
    await router.invalidate();
    settleChat(threadId);

    // Sending must not pull back a reader who has moved on.
    if (!mounted.current || router.history.location.state.__TSR_key !== place) {
      return;
    }

    await router.navigate({
      params: { chatId: threadId },
      to: "/chats/$chatId",
    });
  };

  const busy = isLoading || status === "submitted" || status === "streaming";

  useComposerQueue(queue, {
    // Not while the transcript loads or a run is rejoined, nor before the chat exists.
    ready: !draft && !busy && !isHydrating,
    send: sendNext,
  });

  const steer = async (prompt: ComposerMessage<unknown>, id: string) =>
    await steerPrompt(threadId, prompt, id);

  const submit = async (
    prompt: ComposerMessage<unknown>,
    intent: ComposerIntent
  ) => {
    if (busy) {
      const id = queue.add(prompt);

      if (intent === "steer") {
        void queue.steer(id, steer);
      }
    } else {
      await (draft ? sendFirst(prompt) : sendNext(prompt));
    }
  };

  const images = useMemo(
    () =>
      messages.flatMap((message) =>
        message.role === "assistant" ? generatedImagesOf(message.parts) : []
      ),
    [messages]
  );

  /*
   * Every generated image is context the draft may mention or attach. The one open in the
   * lightbox is attached while it shows, from the moment the lightbox mounts, so the box is
   * measured with it before the image is fitted above. Paging attaches the next; closing lets it go.
   */
  const gallery = useMemo(() => createLightboxHandle(), []);
  const viewing = useActiveLightbox(gallery);
  const viewed = viewing ? images.at(viewing.index) : undefined;
  const context = useMemo(() => images.map(imageReference), [images]);

  const attached = useMemo(
    () => (viewed ? [imageReference(viewed)] : []),
    [viewed]
  );

  const resolve = useMemo(() => resolveImages(images), [images]);
  const history = useMemo(() => sentDrafts(messages), [messages]);
  const { restoreDraft, onDraftChange } = useChatDraft(draftKey);

  return (
    <Lightbox handle={gallery}>
      <Composer
        context={context}
        attached={attached}
        resolve={resolve}
        history={history}
        restoreDraft={restoreDraft}
        onDraftChange={onDraftChange}
        className={
          empty
            ? "flex min-h-0 flex-1 flex-col justify-center gap-section"
            : "flex min-h-0 flex-1 flex-col"
        }
        autoFocus={draft && autoFocus}
        // Only a new chat is greeted; opening or remounting one that exists is quiet.
        entrance={draft}
        busy={busy}
        queue={queue}
        stash={stash}
        onSteer={steer}
        // A send now would discard the transcript still loading.
        blocked={!draft && isHydrating}
        onStop={stop}
        onSubmit={submit}
      >
        {empty ? (
          <h1 className="mx-auto w-full max-w-3xl px-6 text-title text-balance">
            What should the agent do?
          </h1>
        ) : (
          <Transcript
            threadId={threadId}
            messages={messages}
            status={shownStatus}
            error={unsent ? undefined : runError?.message}
            onRetry={() => {
              void reload();
            }}
          />
        )}
        {/* At the foot of the chat, or under the open image. */}
        <LightboxCompanion
          ref={ref}
          className="mx-auto w-full max-w-3xl px-6 pb-6"
        >
          <ComposerPanel />
        </LightboxCompanion>
        <ComposerStarters shown={empty} />
        <LightboxGallery
          label="Generated images"
          items={images.map((image) => ({ ...image, label: image.alt }))}
        >
          <LightboxCompanionSlot className="w-full max-w-3xl" />
        </LightboxGallery>
      </Composer>
    </Lightbox>
  );
};

interface Draft {
  id: string;
  /** The visit it was first sent from, once it has been sent. */
  sentFrom: string | null;
}

/*
 * The chat on screen is the URL's, or else a draft with an id of its own. The id becomes the
 * URL's when the first run starts, so the surface stays; the next new chat gets another.
 */
const useThreadId = (chatId: string | undefined) => {
  const visit = useRouterState({
    select: (state) => state.resolvedLocation?.state.__TSR_key ?? "",
  });

  const [draft, setDraft] = useState<Draft>(() => ({
    id: crypto.randomUUID(),
    sentFrom: null,
  }));

  const taken = chatId === draft.id;

  const left =
    chatId === undefined && draft.sentFrom !== null && draft.sentFrom !== visit;

  if (taken || left) {
    setDraft({ id: crypto.randomUUID(), sentFrom: null });
  }

  const markSent = () => {
    setDraft((current) => ({ ...current, sentFrom: visit }));
  };

  return { threadId: chatId ?? draft.id, markSent };
};

const ChatLayout = () => {
  const { chatId } = useParams({ strict: false });
  const { threadId, markSent } = useThreadId(chatId);

  return (
    <>
      <ChatSurface
        key={threadId}
        threadId={threadId}
        draft={chatId === undefined}
        draftKey={chatId ?? newChatDraft}
        onSend={markSent}
      />
      <Outlet />
    </>
  );
};

export { ChatLayout, ChatSurface };
