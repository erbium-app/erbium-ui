import type { ResponseStatus } from "@erbium/ui/blocks/streaming-response";
import { createChat } from "@shadcn/helpers/tanstack-ai";
import { useChat } from "@tanstack/ai-react";
import type { ConnectConnectionAdapter } from "@tanstack/ai-react";
import { useCallback, useEffect, useId, useMemo, useRef } from "react";

/*
 * A stand-in for a model's reply, so streaming examples run without a server. The reply is a
 * scripted TanStack AI run: `useChat` reads it through a connection, as it reads a server's, so
 * the status and text are the ones an app gets from its own client.
 */

interface SimulatedReplyOptions {
  /** Milliseconds between the words of the reply. */
  interval?: number;
  /** How long the "model" thinks before the first word. */
  delay?: number;
}

// The prompt the scripted run answers. Its words don't matter; the run streams the same reply.
const prompt = "Reply";

const idle: ConnectConnectionAdapter = {
  connect: () => {
    throw new Error("Start a reply before reading it.");
  },
};

/**
 * The text and status of a pretend reply, for `StreamingResponse`. `start` streams a reply from
 * empty, `stop` keeps the text so far, and `reset` clears it.
 */
const useSimulatedReply = () => {
  const threadId = useId();
  const script = useRef<ConnectConnectionAdapter>(idle);

  // One connection for the chat's life that reads whichever script `start` set last.
  const connection = useMemo<ConnectConnectionAdapter>(
    () => ({
      connect: (...input) => script.current.connect(...input),
    }),
    []
  );

  const chat = useChat({ connection, threadId });
  const { clear, messages, sendMessage, status, stop: stopChat } = chat;

  const start = useCallback(
    async (
      text: string,
      { interval, delay = 600 }: SimulatedReplyOptions = {}
    ) => {
      stopChat();
      clear();
      script.current = createChat()
        .user(prompt)
        .sleep(delay)
        .assistant(({ writer }) => {
          writer.text(text, { delayMs: interval ?? 24 });
        })
        .transport({ delayMs: interval ?? 24 });

      await sendMessage(prompt);
    },
    [clear, sendMessage, stopChat]
  );

  const reset = useCallback(() => {
    stopChat();
    clear();
  }, [clear, stopChat]);

  useEffect(() => stopChat, [stopChat]);

  const reply = messages.findLast((message) => message.role === "assistant");

  const text =
    reply?.parts
      .flatMap((part) => (part.type === "text" ? [part.content] : []))
      .join("") ?? "";

  return {
    reset,
    start,
    text,
    status: status satisfies ResponseStatus,
    stop: stopChat,
  };
};

export { useSimulatedReply };
