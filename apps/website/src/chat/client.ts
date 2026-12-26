/* oxlint-disable unicorn/catch-error-name, eslint/no-await-in-loop, react/todo, react-doctor/no-ref-current-in-render, react-doctor/no-set-state-after-await-in-effect, react/set-state-in-effect, eslint/no-loop-func, anti-slop/no-unknown-parameters, anti-slop/no-unsafe-dictionary-type, anti-slop/no-conditional-empty-object-spread, anti-slop/require-safety-comment-for-type-assertion, sonarjs/shorthand-property-grouping, sonarjs/no-duplicate-string, typescript/no-unsafe-type-assertion -- an SSE reader retries from the last event id and applies OpenCode wire events through the shared reducer. */
import {
  applySessionEvent,
  initialSessionState,
} from "@erbium-ui/react/streaming-response";
import type {
  OpenCodeSessionEvent,
  OpenCodeSessionState,
} from "@erbium-ui/react/streaming-response";
import { useCallback, useEffect, useRef, useState } from "react";

import type { PromptInput } from "./schema";

/*
 * The browser's OpenCode session reader. It loads a chat, follows its run's OpenCode events over
 * Server-Sent Events and folds them with the shared reducer, so a reload replays the same events
 * into the same view. A dropped stream reconnects from the last event id it read.
 */

interface StartResponse {
  runId: string;
  state: OpenCodeSessionState;
}

interface HydrateResponse {
  activeRun: string | null;
  state?: OpenCodeSessionState;
}

interface SendOptions {
  id?: string | undefined;
  prompt: typeof PromptInput.Type;
}

const decoder = new TextDecoder();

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

/** Reads an SSE response, calling `onEvent` with each parsed OpenCode event and its id. */
const readEvents = async (
  response: Response,
  onEvent: (event: OpenCodeSessionEvent, id: number | undefined) => void
) => {
  if (!response.body) {
    throw new Error("The chat returned no stream.");
  }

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
      let id: number | undefined;
      let data = "";

      for (const line of frame.split("\n")) {
        if (line.startsWith("id: ")) {
          id = Number(line.slice(4));
        } else if (line.startsWith("data: ")) {
          data += line.slice(6);
        }
      }

      if (data !== "") {
        // SAFETY: the server writes OpenCode v2 events as JSON on each data line.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- parsed SSE event payload.
        onEvent(JSON.parse(data) as OpenCodeSessionEvent, id);
      }
    }
  }
};

interface UseOpenCodeChatOptions {
  onFinish?: () => void;
  threadId: string;
  workspaceSlug: string;
}

/** Reads one chat's OpenCode session, its runs and its steering endpoint. */
export const useOpenCodeChat = ({
  onFinish,
  threadId,
  workspaceSlug,
}: UseOpenCodeChatOptions) => {
  const [state, setState] = useState<OpenCodeSessionState>(initialSessionState);
  const [isHydrating, setIsHydrating] = useState(true);
  const [activeRun, setActiveRun] = useState<string | null>(null);
  const [error, setError] = useState<string | undefined>(undefined);
  const stateRef = useRef(state);
  const followAbort = useRef<AbortController | null>(null);
  const finishRef = useRef(onFinish);

  useEffect(() => {
    finishRef.current = onFinish;
  }, [onFinish]);

  const publish = useCallback((next: OpenCodeSessionState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const follow = useCallback(
    async (runId: string, after: number, start: OpenCodeSessionState) => {
      followAbort.current?.abort();
      const controller = new AbortController();
      followAbort.current = controller;
      let cursor = after;
      let current = start;
      let attempt = 0;

      while (!controller.signal.aborted) {
        try {
          const response = await fetch(
            `/api/chat?runId=${encodeURIComponent(runId)}&offset=${String(cursor)}`,
            {
              headers: cursor > 0 ? { "last-event-id": String(cursor) } : {},
              signal: controller.signal,
            }
          );

          if (!response.ok) {
            throw new Error(
              `The run could not be followed (${String(response.status)}).`
            );
          }

          if (current.connection !== "connected") {
            current = applySessionEvent(current, {
              data: { status: "connected" },
              type: "client.connection",
            });
            publish(current);
          }

          await readEvents(response, (event, id) => {
            if (id !== undefined) {
              cursor = id;
            }

            current = applySessionEvent(current, event);

            if (event.type === "session.execution.failed") {
              setError(event.data.error.message);
            }

            publish(current);
          });

          // The server closes the stream once the run is done.
          setActiveRun(null);
          finishRef.current?.();

          return;
        } catch (cause) {
          if (controller.signal.aborted) {
            return;
          }

          attempt += 1;

          if (attempt > 4) {
            setActiveRun(null);
            setError(messageOf(cause));
            publish(
              applySessionEvent(current, {
                data: { status: "connected" },
                type: "client.connection",
              })
            );

            return;
          }

          current = applySessionEvent(current, {
            data: { status: "reconnecting" },
            type: "client.connection",
          });
          publish(current);

          try {
            await sleep(150 * 2 ** attempt, controller.signal);
          } catch {
            return;
          }
        }
      }
    },
    [publish]
  );

  useEffect(() => {
    const controller = new AbortController();

    followAbort.current?.abort();
    setIsHydrating(true);
    setError(undefined);
    setActiveRun(null);
    publish(initialSessionState);

    const load = async () => {
      try {
        const response = await fetch(
          `/api/chat?threadId=${encodeURIComponent(threadId)}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(
            `The chat could not be loaded (${String(response.status)}).`
          );
        }

        const loaded = (await response.json()) as HydrateResponse;

        if (controller.signal.aborted) {
          return;
        }

        const loadedState = loaded.state ?? initialSessionState;
        publish(loadedState);
        setIsHydrating(false);

        if (loaded.activeRun !== null) {
          setActiveRun(loaded.activeRun);
          void follow(loaded.activeRun, 0, loadedState);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setIsHydrating(false);
          setError(messageOf(cause));
        }
      }
    };

    void load();

    return () => {
      controller.abort();
      followAbort.current?.abort();
    };
  }, [follow, publish, threadId]);

  const sendMessage = useCallback(
    async ({ id, prompt }: SendOptions) => {
      setError(undefined);
      const runId = crypto.randomUUID();
      let response: Response;

      try {
        response = await fetch("/api/chat", {
          body: JSON.stringify({
            id,
            prompt,
            runId,
            threadId,
            workspaceSlug,
          }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
      } catch (cause) {
        throw new Error(
          "Send unconfirmed. Check the conversation before retrying.",
          { cause }
        );
      }

      if (!response.ok) {
        throw new Error(
          response.status === 409
            ? "A reply is already running."
            : "Send unconfirmed. Check the conversation before retrying."
        );
      }

      const started = (await response.json()) as StartResponse;
      publish(started.state);
      setActiveRun(started.runId);
      // Following runs in the background; the host has taken the prompt once the POST answers.
      void follow(started.runId, 0, started.state);
    },
    [follow, publish, threadId, workspaceSlug]
  );

  const stop = useCallback(() => {
    if (activeRun === null) {
      return;
    }

    void fetch("/api/chat/cancel", {
      body: JSON.stringify({ runId: activeRun, threadId }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
  }, [activeRun, threadId]);

  const steer = useCallback(
    async (prompt: {
      id: string;
      metadata?: Record<string, unknown> | undefined;
      text: string;
    }) => {
      const response = await fetch("/api/chat/steer", {
        body: JSON.stringify({ ...prompt, threadId }),
        headers: { "content-type": "application/json" },
        method: "POST",
      });

      if (!response.ok) {
        return false;
      }

      return (await response.json()) as boolean;
    },
    [threadId]
  );

  const reload = useCallback(async () => {
    const last = stateRef.current.messages.findLast(
      (message) => message.type === "user"
    );

    if (last?.type !== "user") {
      return;
    }

    const files = (last.files ?? []).flatMap((file) => {
      if (file.source.type === "uri") {
        return [{ name: file.name, uri: file.source.uri }];
      }

      return file.data === ""
        ? []
        : [
            {
              name: file.name,
              uri: `data:${file.mime};base64,${file.data}`,
            },
          ];
    });

    await sendMessage({
      id: last.id,
      prompt: {
        ...(files.length > 0 ? { files } : {}),
        ...(last.metadata === undefined ? {} : { metadata: last.metadata }),
        text: last.text,
      },
    });
  }, [sendMessage]);

  return {
    activeRun,
    chat: {
      connection: state.connection,
      forms: state.forms,
      isHydrating,
      permissions: state.permissions,
      status: state.status,
      stop,
    },
    error,
    isHydrating,
    messages: state.messages,
    reload,
    sendMessage,
    state,
    status: state.status,
    steer,
    stop,
  };
};

export type { SendOptions };
