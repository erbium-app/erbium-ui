import type { Chat, ChatSummary } from "./schema";

type ChatRecord = typeof Chat.Type;

type ChatListing = typeof ChatSummary.Type;

/*
 * An in-memory list of chats for development: titles, activity and a new chat's first prompt.
 * Transcripts are saved by TanStack AI's persistence (`persistence.server.ts`). The list lives on
 * `globalThis`, so it survives hot reloads and is lost when the server restarts. Replace these
 * functions with a database; the HTTP API (`src/http`) calls nothing else.
 */

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumChats: Map<string, ChatRecord> | undefined;
}

globalThis.erbiumChats ??= new Map();

const chats = globalThis.erbiumChats;

const titleLength = 48;

const titleFrom = (prompt: string) => {
  const line = prompt.trim().split("\n", 1)[0] ?? "";

  return line.length > titleLength
    ? `${line.slice(0, titleLength - 1).trimEnd()}…`
    : line;
};

const summaryOf = ({ id, title, updatedAt }: ChatRecord): ChatListing => ({
  id,
  title,
  updatedAt,
});

export const listChats = (): ChatListing[] =>
  [...chats.values()]
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
    .map(summaryOf);

export const findChat = (id: string) => chats.get(id);

/** Starts a chat whose first prompt the chat page sends once it opens. */
export const createChat = (prompt: string): ChatRecord => {
  const chat: ChatRecord = {
    id: crypto.randomUUID(),
    pendingPrompt: prompt,
    title: titleFrom(prompt),
    updatedAt: Date.now(),
  };

  chats.set(chat.id, chat);

  return chat;
};

/** A run started: the chat moves to the top, and its first prompt is now in the transcript. */
export const touchChat = ({ id, title }: ChatRecord) => {
  chats.set(id, { id, title, updatedAt: Date.now() });
};

/** Gives a chat a better title, keeping its place in the list. */
export const renameChat = (id: string, title: string) => {
  const chat = chats.get(id);

  if (chat !== undefined) {
    chats.set(id, { ...chat, title });
  }
};
