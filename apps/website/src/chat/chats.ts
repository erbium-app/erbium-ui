import { createServerFn } from "@tanstack/react-start";
import { Schema } from "effect";

import { loadTranscript } from "./persistence.server";
import { ChatId, NewChat } from "./schema";
import { createChat, findChat, listChats } from "./store.server";
import type { Chat } from "./types";

/** The sidebar's chat list, most recently active first. */
export const getChats = createServerFn().handler(() => listChats());

/** One chat with its transcript, or `null` when it does not exist. */
export const getChat = createServerFn()
  .validator(Schema.toStandardSchemaV1(ChatId))
  .handler(async ({ data }): Promise<Chat | null> => {
    const chat = findChat(data.id);

    if (chat === undefined) {
      return null;
    }

    return { ...chat, transcript: await loadTranscript(chat.id) };
  });

/** Starts a chat from its first prompt. The chat page then sends it. */
export const startChat = createServerFn({ method: "POST" })
  .validator(Schema.toStandardSchemaV1(NewChat))
  .handler(({ data }) => {
    const chat = createChat(data.prompt.trim());

    return { id: chat.id };
  });
