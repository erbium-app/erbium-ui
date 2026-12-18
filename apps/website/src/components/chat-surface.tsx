import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";
import {
  Lightbox,
  LightboxGallery,
  useLightboxContext,
} from "@erbium/ui/blocks/lightbox";
import { EventType } from "@tanstack/ai";
import { fetchServerSentEvents, useChat } from "@tanstack/ai-react";
import {
  Outlet,
  useParams,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { agentTools } from "@/chat/tools";
import { settleChat, startChat } from "@/components/chat-list";
import { Composer, ComposerPanel } from "@/components/composer";
import { generatedImagesOf, Transcript } from "@/components/transcript";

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

/** The prompt box's size where it last sat in the dock, so its place in the lightbox matches. */
interface BoxSize {
  width: number;
  height: number;
}

/*
 * The box's place at the foot of the chat. While an image is open the box moves into the
 * lightbox, and the dock keeps its height, so the transcript stays put and the image shrinks back
 * to where it was. The box renders here or in the lightbox, never both, and whichever place holds
 * it carries `data-lightbox-companion`, so the lightbox's transition moves it from one to the other.
 */
const ComposerDock = ({
  ref,
  size,
  onResize,
}: {
  ref: RefObject<HTMLDivElement | null>;
  size: BoxSize | undefined;
  onResize: (size: BoxSize) => void;
}) => {
  const { open } = useLightboxContext();
  const holder = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = holder.current;
    let observer: ResizeObserver | undefined;

    if (element && !open) {
      const measure = () => {
        onResize({ height: element.offsetHeight, width: element.offsetWidth });
      };

      measure();
      observer = new ResizeObserver(measure);
      observer.observe(element);
    }

    return () => {
      observer?.disconnect();
    };
  }, [open, onResize]);

  return (
    <div ref={ref} className="mx-auto w-full max-w-3xl px-6 pb-6">
      <div
        ref={holder}
        data-lightbox-companion={open ? undefined : ""}
        style={open ? { height: size?.height } : undefined}
      >
        {open ? null : <ComposerPanel />}
      </div>
    </div>
  );
};

/*
 * The box's place under the open image. It takes the box's size as soon as the lightbox mounts,
 * before the lightbox fits the image above it, so nothing moves once the box arrives with the
 * open transition.
 */
const LightboxComposer = ({ size }: { size: BoxSize | undefined }) => {
  const { open } = useLightboxContext();

  return (
    <div className="flex w-full justify-center pb-4">
      <div
        data-lightbox-companion={open ? "" : undefined}
        className="w-full max-w-3xl text-start"
        style={{ height: open ? undefined : size?.height, width: size?.width }}
      >
        {open ? <ComposerPanel /> : null}
      </div>
    </div>
  );
};

interface ChatSurfaceProps {
  threadId: string;
  /** No URL names this chat yet: it gets one once its first run starts. */
  draft: boolean;
  onSend: () => void;
}

/**
 * One chat: its transcript over the composer, or the composer alone in the middle before the
 * first message. `useChat` sends, loads and rejoins; the server keeps the transcript.
 */
const ChatSurface = ({ threadId, draft, onSend }: ChatSurfaceProps) => {
  const router = useRouter();
  const pending = useRef<(() => void) | null>(null);
  const mounted = useRef(true);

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

  const send = async (prompt: string) => {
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
  };

  const sendFirst = async (prompt: string) => {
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

  const [boxSize, setBoxSize] = useState<BoxSize>();

  const images = messages.flatMap((message) =>
    message.role === "assistant" ? generatedImagesOf(message.parts) : []
  );

  return (
    <Composer
      className={
        empty
          ? "flex min-h-0 flex-1 flex-col justify-center gap-section"
          : "flex min-h-0 flex-1 flex-col"
      }
      autoFocus={draft}
      busy={isLoading || status === "submitted" || status === "streaming"}
      // A send now would discard the transcript still loading.
      blocked={!draft && isHydrating}
      onStop={stop}
      onSubmit={draft ? sendFirst : send}
    >
      <Lightbox>
        {empty ? (
          <h1 className="mx-auto w-full max-w-3xl px-6 text-title text-balance">
            What should the agent do?
          </h1>
        ) : (
          <Transcript
            threadId={threadId}
            messages={messages}
            status={catchingUp ? "submitted" : status}
            error={runError?.message}
            onRetry={() => {
              void reload();
            }}
          />
        )}
        <ComposerDock ref={ref} size={boxSize} onResize={setBoxSize} />
        <LightboxGallery
          label="Generated images"
          items={images.map((image) => ({ ...image, label: image.alt }))}
        >
          <LightboxComposer size={boxSize} />
        </LightboxGallery>
      </Lightbox>
    </Composer>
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
        onSend={markSent}
      />
      <Outlet />
    </>
  );
};

export { ChatLayout };
