import type { Chat, ChatMessage, ChatSummary } from "./types";

/*
 * An in-memory chat store for development. It lives on `globalThis`, so it survives hot reloads
 * and is lost when the server restarts. Replace these functions with a database; the server
 * functions and the API route call nothing else.
 */
/** A reply being written: its saved message, and the means to cancel it. */
interface Reply {
  controller: AbortController;
  message: ChatMessage;
}

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumChats: Map<string, Chat> | undefined;
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumReplies: Map<string, Reply> | undefined;
}

globalThis.erbiumChats ??= new Map();

globalThis.erbiumReplies ??= new Map();

const chats = globalThis.erbiumChats;

// At most one reply per chat is in flight.
const replies = globalThis.erbiumReplies;

const titleLength = 48;

const titleFrom = (prompt: string) => {
  const line = prompt.trim().split("\n", 1)[0] ?? "";

  return line.length > titleLength
    ? `${line.slice(0, titleLength - 1).trimEnd()}…`
    : line;
};

const summaryOf = ({ id, title, updatedAt }: Chat): ChatSummary => ({
  id,
  title,
  updatedAt,
});

export const listChats = (): ChatSummary[] =>
  [...chats.values()]
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
    .map(summaryOf);

export const findChat = (id: string) => chats.get(id);

export const createChat = (prompt: string): Chat => {
  const chat: Chat = {
    id: crypto.randomUUID(),
    messages: [{ content: prompt, id: crypto.randomUUID(), role: "user" }],
    title: titleFrom(prompt),
    updatedAt: Date.now(),
  };

  chats.set(chat.id, chat);

  return chat;
};

export const appendMessage = (
  chat: Chat,
  role: ChatMessage["role"],
  content: string,
  id: string = crypto.randomUUID()
): ChatMessage => {
  const message: ChatMessage = { id, content, role };

  chat.messages.push(message);
  chat.updatedAt = Date.now();

  return message;
};

const removeMessage = (chat: Chat, message: ChatMessage) => {
  chat.messages = chat.messages.filter((saved) => saved !== message);
};

/** Cancels the chat's reply in flight, if any, and drops it when it has no text yet. */
export const cancelReply = (chat: Chat) => {
  const reply = replies.get(chat.id);

  if (reply === undefined) {
    return;
  }

  replies.delete(chat.id);
  reply.controller.abort();

  if (reply.message.content === "") {
    removeMessage(chat, reply.message);
  }
};

/** Saves an empty reply for the agent to write into, cancelling any reply still in flight. */
export const beginReply = (chat: Chat, id: string): Reply => {
  cancelReply(chat);

  const reply: Reply = {
    controller: new AbortController(),
    message: appendMessage(chat, "assistant", "", id),
  };

  replies.set(chat.id, reply);

  return reply;
};

/** Ends a reply. One that never received text is dropped. */
export const endReply = (chat: Chat, reply: Reply) => {
  if (replies.get(chat.id) === reply) {
    replies.delete(chat.id);
  }

  if (reply.message.content === "") {
    removeMessage(chat, reply.message);
  }
};
