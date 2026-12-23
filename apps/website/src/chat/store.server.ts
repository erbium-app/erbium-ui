import type { Chat } from "./schema";

type ChatRecord = typeof Chat.Type;

/*
 * An in-memory list of chats for development: their titles and when each was last active.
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

/** The chats of one workspace, newest first. */
export const listChats = (workspaceId: string): ChatRecord[] =>
  [...chats.values()]
    .filter((chat) => chat.workspaceId === workspaceId)
    .toSorted((a, b) => b.updatedAt - a.updatedAt);

export const findChat = (id: string) => chats.get(id);

/** Starts a chat in a workspace, untitled until `nameChat`. */
export const createChat = (id: string, workspaceId: string): ChatRecord => {
  const chat: ChatRecord = {
    title: "",
    updatedAt: Date.now(),
    workspaceId,
    id,
  };

  chats.set(chat.id, chat);

  return chat;
};

/** A run started: the chat moves to the top of its workspace's list. */
export const touchChat = (chat: ChatRecord) => {
  chats.set(chat.id, { ...chat, updatedAt: Date.now() });
};

/** Titles a chat, keeping its place in the list. */
export const nameChat = (id: string, title: string) => {
  const chat = chats.get(id);

  if (chat !== undefined) {
    chats.set(id, { ...chat, title });
  }
};
