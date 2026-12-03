import type { ResponseStatus } from "@erbium/ui/blocks/streaming-response";
import { useCallback, useEffect, useRef, useState } from "react";

/*
 * A stand-in for a model's reply, so streaming examples run without a server. In an app, the
 * text and status come from its AI client, such as TanStack AI's `useChat`.
 */

interface SimulatedStreamOptions {
  signal?: AbortSignal;
  /** Characters per chunk. */
  chunkSize?: number;
  /** Milliseconds between chunks. */
  interval?: number;
  /** How long the "model" thinks before the first chunk. */
  delay?: number;
}

const wait = async (milliseconds: number) => {
  // oxlint-disable-next-line promise/avoid-new -- a timer has no promise form in browsers.
  await new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
};

/**
 * Streams `text` a few characters at a time until it ends or `signal` aborts.
 *
 * @yields {string} The next chunk of `text`.
 */
const simulateStream = async function* simulateStream(
  text: string,
  {
    signal,
    chunkSize = 6,
    interval = 24,
    delay = 600,
  }: SimulatedStreamOptions = {}
) {
  await wait(delay);

  for (let start = 0; start < text.length; start += chunkSize) {
    if (signal?.aborted === true) {
      return;
    }

    yield text.slice(start, start + chunkSize);
    // Chunks arrive in order, one after another.
    // oxlint-disable-next-line no-await-in-loop
    await wait(interval);
  }
};

type SimulatedReplyOptions = Omit<SimulatedStreamOptions, "signal">;

interface SimulatedReply {
  text: string;
  status: ResponseStatus;
}

const idle: SimulatedReply = { status: "idle", text: "" };

/** Streams `text`, passing the text so far to `onText`. Resolves with all the text received. */
const play = async (
  text: string,
  options: SimulatedReplyOptions,
  signal: AbortSignal,
  onText: (soFar: string) => void
) => {
  let received = "";

  for await (const chunk of simulateStream(text, { ...options, signal })) {
    received += chunk;
    onText(received);
  }

  return received;
};

/**
 * The text and status of a pretend reply, for `StreamingResponse`. `start` streams a reply from
 * empty, `stop` keeps the text so far, and `reset` clears it.
 */
const useSimulatedReply = () => {
  const [reply, setReply] = useState(idle);
  const current = useRef<AbortController | null>(null);

  const start = useCallback(
    async (text: string, options: SimulatedReplyOptions = {}) => {
      current.current?.abort();

      const controller = new AbortController();

      current.current = controller;
      setReply({ status: "pending", text: "" });

      const received = await play(text, options, controller.signal, (soFar) => {
        setReply({ status: "streaming", text: soFar });
      });

      if (current.current === controller && !controller.signal.aborted) {
        setReply({ status: "complete", text: received });
      }
    },
    []
  );

  const stop = useCallback(() => {
    current.current?.abort();
    setReply((previous) =>
      previous.status === "idle"
        ? previous
        : { ...previous, status: "complete" }
    );
  }, []);

  const reset = useCallback(() => {
    current.current?.abort();
    current.current = null;
    setReply(idle);
  }, []);

  useEffect(
    () => () => {
      current.current?.abort();
    },
    []
  );

  return { ...reply, reset, start, stop };
};

export { useSimulatedReply };
