import { useSessionComposer } from "@erbium-ui/react/composer";
import type { SessionComposerOptions } from "@erbium-ui/react/composer";
import { prefersReducedMotion } from "@erbium-ui/react/reduced-motion";
import type { Target } from "@erbium-ui/react/session";
import {
  createLightboxHandle,
  Lightbox,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxGallery,
  useActiveLightbox,
} from "@erbium/ui/blocks/lightbox";
import { Button } from "@erbium/ui/components/button";
import { readMotion } from "@erbium/ui/lib/motion";
import {
  Outlet,
  useParams,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { Schema } from "effect";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useSessionChat } from "@/chat/client";
import { generatedImage, resolveFile, target } from "@/chat/tools";
import { useDraft } from "@/components/chat-drafts";
import { settleChat, startChat } from "@/components/chat-list";
import { queueOf } from "@/components/chat-queue";
import { useStash } from "@/components/chat-stash";
import { Composer, ComposerPanel } from "@/components/composer";
import { ComposerStarters } from "@/components/composer-starters";
import { SessionSettings } from "@/components/model-selector";
import {
  artifactReference,
  resolveImages,
  sentDrafts,
  Transcript,
} from "@/components/transcript";

const identities = new Map([["demo", "You"]]);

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
  draftKey: string;
  sessionKey: string;
  onSend: () => void;
}

const ChatHost = (props: ChatSurfaceProps) => {
  const router = useRouter();

  const [destination, setDestination] = useState<Target>(target);

  const chat = useSessionChat({
    destination,
    onFinish: () => {
      void router.invalidate();
    },
    threadId: props.threadId,
    workspaceSlug: props.workspaceSlug,
  });

  return (
    <ChatSurface
      {...props}
      {...chat}
      settings={
        props.draft || chat.view.turn ? (
          <SessionSettings
            value={chat.view.turn?.target ?? destination}
            onChange={setDestination}
            locked={!props.draft || Boolean(chat.view.turn)}
            models={chat.capabilities.models}
          />
        ) : null
      }
    />
  );
};

const ChatSurface = ({
  threadId,
  workspaceSlug,
  draft,
  autoFocus = true,
  draftKey,
  sessionKey,
  onSend,
  settings,
  ...chat
}: ChatSurfaceProps &
  ReturnType<typeof useSessionChat> & { settings: React.ReactNode }) => {
  const router = useRouter();
  const queue = useMemo(() => queueOf(sessionKey), [sessionKey]);
  const stash = useStash(sessionKey, draftKey);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  const {
    view,
    capabilities,
    onError,
    error: hostError,
    isHydrating,
    reload,
  } = chat;

  const empty = draft && view.messages.length === 0;
  const { ref, capture } = useGlide(!empty);

  const onAction: SessionComposerOptions["onAction"] = async (
    action,
    id,
    signal
  ) => {
    if (!draft || action._tag !== "Message") {
      await chat.onAction(action, id, signal);

      return;
    }

    const { __TSR_key: place } = router.history.location.state;
    onSend();
    startChat(workspaceSlug, threadId);
    capture();

    try {
      await chat.onAction(action, id, signal);
    } catch (error) {
      if (mounted.current) {
        capture();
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

  const options = { view, capabilities, onAction, onError };

  const session = useSessionComposer({
    ...options,
    queue,
    isHydrating: !draft && (isHydrating || hostError !== undefined),
    // Only resume a held queue after the host confirms the stop.
    view:
      view.state === "stopped" && view.end?.uncertain !== true
        ? { ...view, state: "finished" }
        : view,
  });

  const images = useMemo(
    () =>
      view.items.flatMap(({ item }) => {
        const image =
          item?._tag === "Artifact" ? generatedImage(item.file) : undefined;

        return image ? [image] : [];
      }),
    [view.items]
  );

  const gallery = useMemo(() => createLightboxHandle(), []);
  const viewing = useActiveLightbox(gallery);
  const viewed = viewing ? images.at(viewing.index) : undefined;
  const context = useMemo(() => images.map(artifactReference), [images]);

  const attached = useMemo(
    () => (viewed ? [artifactReference(viewed)] : []),
    [viewed]
  );

  const resolve = useMemo(() => resolveImages(images), [images]);
  const history = useMemo(() => sentDrafts(view), [view]);
  const { restoreDraft, onDraftChange } = useDraft(draftKey);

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
        images={images}
        capabilities={capabilities}
        session={session}
        stash={stash}
      >
        {empty ? (
          <h1 className="mx-auto w-full max-w-3xl px-6 text-title text-balance">
            What should the agent do?
          </h1>
        ) : (
          <Transcript
            identities={identities}
            view={view}
            images={images}
            resolveFile={resolveFile}
            openSession={(chatId) => {
              void router.navigate({
                to: "/w/$workspaceSlug/chats/$chatId",
                params: { workspaceSlug, chatId },
                hash:
                  view.children.find((child) => child.childId === chatId)
                    ?.notice?.turnId ?? "",
              });
            }}
          />
        )}
        <LightboxCompanion
          ref={ref}
          className="mx-auto w-full max-w-3xl px-6 pb-6"
        >
          {(hostError !== undefined || view.end?.uncertain === true) && (
            <div>
              {hostError}
              <Button onClick={reload}>Refresh</Button>
            </div>
          )}
          <ComposerPanel {...options} settings={settings} />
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

const ChatLayout = ({
  userId,
  workspaceId,
}: {
  userId: string;
  workspaceId: string;
}) => {
  const params = useParams({ strict: false });

  const chatId = Schema.is(Schema.String)(params.chatId)
    ? params.chatId
    : undefined;

  const workspaceSlug = Schema.is(Schema.String)(params.workspaceSlug)
    ? params.workspaceSlug
    : "";

  const { threadId, markSent } = useThreadId(chatId, workspaceSlug);
  const sessionKey = JSON.stringify([userId, workspaceId, threadId]);

  return (
    <>
      <ChatHost
        key={sessionKey}
        sessionKey={sessionKey}
        threadId={threadId}
        workspaceSlug={workspaceSlug}
        draft={chatId === undefined}
        draftKey={
          chatId === undefined
            ? JSON.stringify([userId, workspaceId, null])
            : sessionKey
        }
        onSend={markSent}
      />
      <Outlet />
    </>
  );
};

export { ChatLayout };
