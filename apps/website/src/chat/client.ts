import type { SessionComposerOptions } from "@erbium-ui/react/composer";
import type { Command, Target } from "@erbium-ui/react/session";
import { initialView } from "@erbium/showcase/scripted-session";
/* oxlint-disable eslint/no-await-in-loop -- stream reads and reconnect attempts must run in order. */
import { Schema } from "effect";
import { useEffectEvent, useEffect, useRef, useState } from "react";

import { capabilities, isSaved, target } from "./tools";
import type { Saved } from "./tools";

const sleep = async (ms: number, signal: AbortSignal) => {
  // oxlint-disable-next-line promise/avoid-new -- a timer settles the reconnect delay.
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);

    const stop = () => {
      clearTimeout(timer);
      reject(new Error("The request was aborted.", { cause: signal.reason }));
    };

    signal.addEventListener("abort", stop, { once: true });
  });
};

const messageOf = (cause: unknown) =>
  cause instanceof Error ? cause.message : "The chat disconnected.";

const isFailure = Schema.is(Schema.Struct({ error: Schema.String }));

/** The demo host writes one JSON snapshot per SSE frame. */
const readEvents = async (
  response: Response,
  onEvent: (event: Saved) => void
) => {
  if (!response.body) {
    throw new Error("The chat returned no stream.");
  }

  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    let boundary = buffer.indexOf("\n\n");

    while (boundary !== -1) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      boundary = buffer.indexOf("\n\n");

      const data = frame
        .split("\n")
        .flatMap((line) => (line.startsWith("data: ") ? [line.slice(6)] : []))
        .join("\n");

      if (data !== "") {
        const saved: unknown = JSON.parse(data);

        if (!isSaved(saved)) {
          throw new Error("Refresh with compatible history.");
        }

        onEvent(saved);
      }
    }
  }
};

const readSaved = async (response: Response) => {
  if (!response.ok) {
    throw new Error("Send unconfirmed. Check the conversation.");
  }

  const value: unknown = await response.json();

  if (!isSaved(value)) {
    if (isFailure(value)) {
      throw new Error(value.error);
    }

    throw new Error("Refresh with compatible history.");
  }

  return value;
};

const load = async (id: string, signal: AbortSignal) =>
  await readSaved(
    await fetch(`/api/chat?threadId=${encodeURIComponent(id)}`, { signal })
  );

const follow = async (
  initial: Saved,
  signal: AbortSignal,
  accept: (saved: Saved) => void
) => {
  let saved = initial;

  const receive = (next: Saved) => {
    if (
      next.view.sessionId === initial.view.sessionId &&
      next.view.seq >= saved.view.seq
    ) {
      saved = next;
      accept(next);
    }
  };

  while (saved.activeRun !== null && !signal.aborted) {
    try {
      const response = await fetch(
        `/api/chat?runId=${encodeURIComponent(saved.activeRun)}`,
        { signal }
      );

      if (!response.ok) {
        throw new Error("Disconnected");
      }

      await readEvents(response, receive);
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      if (messageOf(error).includes("compatible history")) {
        throw error;
      }
    }

    if (saved.activeRun !== null) {
      await sleep(250, signal);
      const next = await load(initial.view.sessionId, signal);

      if (next.view.seq >= saved.view.seq) {
        saved = next;
        accept(next);
      }
    }
  }
};

interface ChatOptions {
  threadId: string;
  destination?: Target | null;
  workspaceSlug: string;
  onFinish: () => void;
}

export const useSessionChat = ({
  destination = target,
  threadId,
  workspaceSlug,
  onFinish,
}: ChatOptions) => {
  const [saved, setSaved] = useState<Saved>({
    version: 1,
    view: { ...initialView, sessionId: threadId },
    activeRun: null,
  });

  const [connectionError, setConnectionError] = useState<string>();
  const [isHydrating, setIsHydrating] = useState(true);
  const [revision, setRevision] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  }, [onFinish]);

  const accept = (next: Saved) => {
    if (next.view.sessionId === threadId) {
      setSaved((current) =>
        current.view.sessionId === threadId && current.view.seq > next.view.seq
          ? current
          : next
      );
    }
  };

  const connect = async (start: Promise<Saved>) => {
    controller.current?.abort();
    const connection = new AbortController();
    controller.current = connection;
    const first = await start;

    if (connection.signal.aborted) {
      return;
    }

    accept(first);
    setIsHydrating(false);
    setConnectionError(undefined);

    if (first.activeRun !== null) {
      const monitor = async () => {
        try {
          await follow(first, connection.signal, accept);

          if (!connection.signal.aborted) {
            finish.current();
          }
        } catch (error) {
          if (!connection.signal.aborted) {
            setConnectionError(messageOf(error));
          }
        }
      };

      void monitor();
    }
  };

  const hydrate = useEffectEvent(async (request: AbortController) => {
    try {
      await connect(load(threadId, request.signal));
    } catch (error) {
      if (!request.signal.aborted) {
        setConnectionError(messageOf(error));
        setIsHydrating(false);
      }
    }
  });

  useEffect(() => {
    const request = new AbortController();
    // oxlint-disable-next-line react/set-state-in-effect -- the snapshot arrives asynchronously from the host.
    void hydrate(request);

    return () => {
      request.abort();
      controller.current?.abort();
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- reconnect on explicit refresh or a different session.
  }, [threadId, revision]);

  const view =
    saved.view.sessionId === threadId
      ? saved.view
      : { ...initialView, sessionId: threadId };

  const onAction: SessionComposerOptions["onAction"] = async (
    action,
    id,
    signal
  ) => {
    if (destination === null && !view.turn) {
      throw new Error("Choose session settings before sending.");
    }

    const command: Command = {
      id,
      version: 1,
      sessionId: threadId,
      action:
        action._tag === "Message" && !view.turn && destination
          ? { target: destination, _tag: "Start", prompt: action.prompt }
          : action,
    };

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ command, workspaceSlug }),
      signal: signal ?? null,
    });

    const next = await readSaved(response);

    if (action._tag === "Control") {
      accept(next);
    } else {
      await connect(Promise.resolve(next));
    }
  };

  return {
    capabilities,
    view,
    isHydrating,
    onAction,
    error: connectionError,
    onError: (cause: Error) => {
      setConnectionError(cause.message);
    },
    reload: () => {
      setRevision((n) => n + 1);
    },
  };
};
