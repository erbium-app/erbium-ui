/* oxlint-disable anti-slop/require-readable-spacing, sonarjs/no-duplicate-string, sonarjs/shorthand-property-grouping -- scripted OpenCode events for composer examples. */
import type { ComposerChat, ComposerMessage } from "@erbium-ui/react/composer";
import {
  applySessionEvent,
  initialSessionState,
} from "@erbium-ui/react/streaming-response";
import type { OpenCodeEvent } from "@erbium-ui/react/streaming-response";
import { useEffect, useRef, useState } from "react";

import { createScript, sessionID } from "./opencode-script";

/*
 * A stand-in for an OpenCode session, so composer examples run without a server. In an app, pass
 * the session's `session.status`, pending `permissions` and `forms` to `useComposerSession`
 * instead, and wire `send` and `steer` to `sessions.prompt`.
 */

type Prompt = ComposerMessage<unknown>;

// How long the reply takes to begin, and then to finish.
const beginsAfter = 700;

const lasts = 6000;

const useSimulatedChat = () => {
  const [state, setState] = useState(initialSessionState);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const begin = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  const prompts = state.messages.flatMap((message) =>
    message.type === "user" ? [message.text] : []
  );

  const apply = (event: OpenCodeEvent) => {
    setState((current) => applySessionEvent(current, event));
  };

  const stop = () => {
    clearTimeout(timer.current);
    const script = createScript(sessionID);
    const interrupted = script.push(
      "session.execution.interrupted",
      { reason: "user", sessionID },
      { durable: false }
    );
    const idle = script.push(
      "session.status",
      { sessionID, status: { type: "idle" } },
      { durable: false }
    );

    apply(interrupted);
    apply(idle);
    begin.current?.();
    begin.current = null;
  };

  const start = (id: string, text: string, delivery: "queue" | "steer") => {
    clearTimeout(timer.current);
    const script = createScript(sessionID);

    apply(
      script.push("session.inbox.enqueued", {
        inboxID: id,
        item: { delivery, payload: { text }, type: "user" },
        sessionID,
      })
    );
    apply(
      script.push(
        "session.status",
        { sessionID, status: { type: "busy" } },
        { durable: false }
      )
    );
    timer.current = setTimeout(() => {
      begin.current?.();
      begin.current = null;
      timer.current = setTimeout(() => {
        const ended = createScript(sessionID);

        apply(
          ended.push(
            "session.execution.succeeded",
            { sessionID },
            { durable: false }
          )
        );
        apply(
          ended.push(
            "session.status",
            { sessionID, status: { type: "idle" } },
            { durable: false }
          )
        );
      }, lasts);
    }, beginsAfter);
  };

  return {
    prompts,
    chat: {
      forms: state.forms,
      permissions: state.permissions,
      status: state.status,
      stop,
    } satisfies ComposerChat,
    /** Resolves once the reply begins, and gives the prompt back when it is stopped before. */
    send: async (
      { markdown }: Prompt,
      {
        delivery,
        id,
        signal,
      }: { delivery: "queue" | "steer"; id: string; signal: AbortSignal }
    ) => {
      start(id, markdown, delivery);

      // oxlint-disable-next-line promise/avoid-new -- the timer that stands in for a server settles it.
      await new Promise<void>((resolve, reject) => {
        begin.current = resolve;
        signal.addEventListener(
          "abort",
          () => {
            reject(new Error("Stopped before it began."));
          },
          { once: true }
        );
      });
    },
    /** A real agent takes it in before its next step. */
    steer: async ({ markdown }: Prompt, { id }: { id: string }) => {
      await Promise.resolve();
      const script = createScript(sessionID);

      apply(
        script.push("session.inbox.enqueued", {
          inboxID: id,
          item: {
            delivery: "steer",
            payload: { text: markdown },
            type: "user",
          },
          sessionID,
        })
      );

      return true;
    },
  };
};

export { useSimulatedChat };
