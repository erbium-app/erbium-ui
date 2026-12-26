import { useComposerSession } from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";
import {
  createLightboxHandle,
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  useActiveLightbox,
} from "@erbium/ui/blocks/lightbox";
import { readMotion } from "@erbium/ui/lib/motion";
import { EventType } from "@tanstack/ai";
import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import {
  Outlet,
  useParams,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { Schema } from "effect";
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

const connection = fetchServerSentEvents("/api/chat", {
  cancelUrl: "/api/chat/cancel",
});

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

    const { duration, ease } = readMotion();
    const distance = start - element.getBoundingClientRect().top;

    element.animate(
      [{ translate: `0 ${String(distance)}px` }, { translate: "0 0" }],
      { duration: duration.drawer, easing: ease.drawer }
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
  workspaceSlug: string;
  draft: boolean;
  autoFocus?: boolean;
  draftKey?: string;
  onSend: () => void;
}

const ChatSurface = ({
  threadId,
  workspaceSlug,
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
  const [unsent, setUnsent] = useState(false);

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const chat = useChat({
    connection,
    threadId,
    onChunk: (chunk) => {
      if (chunk.type === EventType.RUN_STARTED && chunk.threadId === threadId) {
        pending.current?.();
      }
    },
    onFinish: () => {
      void router.invalidate();
    },
    forwardedProps: { workspaceSlug },
    persistence: true,
    tools: agentTools,
  });

  const {
    messages,
    reload,
    sendMessage,
    setMessages,
    status,
    error: runError,
    isHydrating,
    isLoading,
  } = chat;

  const empty = draft && messages.length === 0;
  const { ref, capture } = useGlide(!empty);

  const catchingUp = (isHydrating || isLoading) && status === "ready";

  const settledStatus = unsent && status === "error" ? "ready" : status;
  const shownStatus = catchingUp ? "submitted" : settledStatus;

  const send = async (prompt: ComposerMessage<unknown>) => {
    // oxlint-disable-next-line promise/avoid-new -- bridge the run-start callback on ES2023, which lacks Promise.withResolvers.
    const receipt = new Promise<void>((resolve) => {
      pending.current = resolve;
    });

    await Promise.race([
      receipt,
      sendMessage(toPrompt(prompt)).then(() => {
        throw new Error(
          "Send unconfirmed. Check the conversation before retrying."
        );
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
    startChat(workspaceSlug, threadId);
    capture();

    try {
      await send(prompt);
    } catch (error) {
      if (mounted.current) {
        capture();
        setMessages([]);
      } else {
        await router.invalidate();
      }

      settleChat(threadId);

      throw error;
    }

    await router.invalidate();
    settleChat(threadId);

    if (!mounted.current || router.history.location.state.__TSR_key !== place) {
      return;
    }

    await router.navigate({
      params: { chatId: threadId, workspaceSlug },
      to: "/w/$workspaceSlug/chats/$chatId",
    });
  };

  const session = useComposerSession({
    queue,
    chat: { ...chat, isHydrating: !draft && isHydrating },
    holdQueue: draft,
    send: draft ? sendFirst : sendNext,
    steer: async (prompt: ComposerMessage<unknown>, { id }) =>
      await steerPrompt(threadId, prompt, id),
  });

  const images = useMemo(
    () =>
      messages.flatMap((message) =>
        message.role === "assistant" ? generatedImagesOf(message.parts) : []
      ),
    [messages]
  );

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
        entrance={draft}
        session={session}
        stash={stash}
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
  sentFrom: string | null;
  workspaceSlug: string;
}

const useThreadId = (chatId: string | undefined, workspaceSlug: string) => {
  const visit = useRouterState({
    select: (state) => state.resolvedLocation?.state.__TSR_key ?? "",
  });

  const [draft, setDraft] = useState<Draft>(() => ({
    id: crypto.randomUUID(),
    sentFrom: null,
    workspaceSlug,
  }));

  const taken = chatId === draft.id;

  const left =
    chatId === undefined && draft.sentFrom !== null && draft.sentFrom !== visit;

  if (taken || left || draft.workspaceSlug !== workspaceSlug) {
    setDraft({
      id: crypto.randomUUID(),
      sentFrom: null,
      workspaceSlug,
    });
  }

  const markSent = () => {
    setDraft((current) => ({ ...current, sentFrom: visit }));
  };

  return { threadId: chatId ?? draft.id, markSent };
};

const ChatLayout = () => {
  const params = useParams({ strict: false });

  const chatId = Schema.is(Schema.String)(params.chatId)
    ? params.chatId
    : undefined;

  const workspaceSlug = Schema.is(Schema.String)(params.workspaceSlug)
    ? params.workspaceSlug
    : "";

  const { threadId, markSent } = useThreadId(chatId, workspaceSlug);

  return (
    <>
      <ChatSurface
        key={threadId}
        threadId={threadId}
        workspaceSlug={workspaceSlug}
        draft={chatId === undefined}
        draftKey={chatId ?? newChatDraft}
        onSend={markSent}
      />
      <Outlet />
    </>
  );
};

export { ChatLayout };
