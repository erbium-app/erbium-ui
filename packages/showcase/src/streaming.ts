/* oxlint-disable anti-slop/require-readable-spacing, react/memo-dependencies, react/exhaustive-effect-dependencies, eslint/no-loop-func, sonarjs/no-nested-functions, sonarjs/shorthand-property-grouping, anti-slop/no-unsafe-dictionary-type -- a scripted OpenCode reply plays its events on timers and holds only the reducer state. */
import {
  applySessionEvent,
  assistantText,
  initialSessionState,
} from "@erbium-ui/react/streaming-response";
import type { OpenCodeSessionState } from "@erbium-ui/react/streaming-response";
import { useCallback, useEffect, useRef, useState } from "react";

import { createScript, sessionID, textScript } from "./opencode-script";
import type { ScriptStep, ScriptTool } from "./opencode-script";

/*
 * A stand-in for a model's reply, so streaming examples run without a server. The reply is a
 * scripted OpenCode v2 event stream: `session.text.delta` events stream into the same reducer a
 * live OpenCode client uses, so the status, text and reasoning are the ones the app gets.
 */

interface SimulatedReplyOptions {
  /** Milliseconds between the words of the reply. */
  interval?: number;
  /** How long the "model" thinks before the first word. */
  delay?: number;
  /** Optional reasoning streamed before the answer. */
  reasoning?: string;
  /** Tool calls made before the answer, with their OpenCode states. */
  tools?: readonly ScriptTool[];
}

const lastAssistant = (state: OpenCodeSessionState) =>
  state.messages.findLast((message) => message.type === "assistant");

/**
 * The text, reasoning and OpenCode session status of a pretend reply. `start` streams a reply
 * from empty, and `stop` interrupts the turn and keeps the text so far.
 */
const useSimulatedReply = () => {
  const [state, setState] = useState<OpenCodeSessionState>(initialSessionState);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const run = useRef(0);

  const clear = () => {
    clearTimeout(timer.current);
    run.current += 1;

    return run.current;
  };

  const start = useCallback(
    async (
      text: string,
      { interval, delay = 600, reasoning, tools }: SimulatedReplyOptions = {}
    ) => {
      const current = clear();
      let next = initialSessionState;
      const steps: ScriptStep[] = textScript(text, {
        delay,
        interval,
        reasoning,
        tools,
      });
      let index = 0;

      setState(next);

      // oxlint-disable-next-line promise/avoid-new -- the script's timer settles playback.
      await new Promise<void>((resolve) => {
        const play = () => {
          if (run.current !== current) {
            resolve();

            return;
          }

          while (index < steps.length) {
            const step = steps[index];

            if (step === undefined) {
              break;
            }

            if (step.after > 0) {
              timer.current = setTimeout(() => {
                next = applySessionEvent(next, step.event);
                setState(next);
                index += 1;
                play();
              }, step.after);

              return;
            }

            next = applySessionEvent(next, step.event);
            setState(next);
            index += 1;
          }

          resolve();
        };

        play();
      });
    },
    []
  );

  const stop = useCallback(() => {
    clear();
    setState((current) => {
      if (current.status.type === "idle") {
        return current;
      }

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

      return applySessionEvent(applySessionEvent(current, interrupted), idle);
    });
  }, []);

  useEffect(
    () => () => {
      clear();
    },
    []
  );

  const assistant = lastAssistant(state);
  const text = assistant?.type === "assistant" ? assistantText(assistant) : "";
  const reasoning =
    assistant?.type === "assistant"
      ? assistant.content
          .flatMap((part) => (part.type === "reasoning" ? [part.text] : []))
          .join("")
      : "";

  return {
    reasoning,
    start,
    state,
    status: state.status,
    stop,
    text,
  };
};

export { useSimulatedReply };

export type { SimulatedReplyOptions };
