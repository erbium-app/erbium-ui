import type { ComposerChat, ComposerMessage } from "@erbium-ui/react/composer";
import { useEffect, useRef, useState } from "react";

/*
 * A stand-in for `useChat` from TanStack AI, so composer examples run without a server. In an app,
 * pass what `useChat` returns to `useComposerSession` instead, and return its `sendMessage` from
 * `send`.
 */

type Prompt = ComposerMessage<unknown>;

// How long the reply takes to begin, and then to finish.
const beginsAfter = 700;

const lasts = 6000;

const useSimulatedChat = () => {
  const [status, setStatus] = useState<ComposerChat["status"]>("ready");
  /** What the reply answers: the prompt that started it, then those that steered it. */
  const [prompts, setPrompts] = useState<readonly string[]>([]);
  const begun = useRef<(() => void) | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (status === "submitted" || status === "streaming") {
      timer = setTimeout(
        () => {
          begun.current?.();
          setStatus(status === "submitted" ? "streaming" : "ready");
        },
        status === "submitted" ? beginsAfter : lasts
      );
    }

    return () => {
      clearTimeout(timer);
    };
  }, [status]);

  return {
    prompts,
    chat: {
      status,
      stop: () => {
        setStatus("ready");
      },
    } satisfies ComposerChat,
    /** Resolves once the reply begins, and gives the prompt back when it is stopped before. */
    send: async ({ markdown }: Prompt, { signal }: { signal: AbortSignal }) => {
      setPrompts([markdown]);
      setStatus("submitted");

      // oxlint-disable-next-line promise/avoid-new -- the timer that stands in for a server settles it.
      await new Promise<void>((resolve, reject) => {
        begun.current = resolve;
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
    steer: async ({ markdown }: Prompt) => {
      await Promise.resolve();
      setPrompts((current) => [...current, markdown]);

      return true;
    },
  };
};

export { useSimulatedChat };
