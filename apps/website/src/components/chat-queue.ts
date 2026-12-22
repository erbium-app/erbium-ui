import { createComposerQueue } from "@erbium-ui/react/composer";
import type { ComposerMessage, ComposerQueue } from "@erbium-ui/react/composer";

export type PromptQueue = ComposerQueue<ComposerMessage<unknown>>;

const queues = new Map<string, PromptQueue>();

/**
 * The follow-ups of one chat. They last as long as the page, so they wait while another chat is
 * open and go out once this one is back.
 */
export const queueOf = (threadId: string): PromptQueue => {
  const queue =
    queues.get(threadId) ?? createComposerQueue<ComposerMessage<unknown>>();

  // The server renders every reader's chats, and none of them has a follow-up yet.
  if (!import.meta.env.SSR) {
    queues.set(threadId, queue);
  }

  return queue;
};
