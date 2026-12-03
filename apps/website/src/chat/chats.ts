import { createServerFn } from "@tanstack/react-start";
import { Schema } from "effect";

import { ChatId, NewChat } from "./schema";
import { createChat, findChat, listChats } from "./store.server";

/** The sidebar's chat list, most recently active first. */
export const getChats = createServerFn().handler(() => listChats());

/** One chat with its messages, or `null` when it does not exist. */
export const getChat = createServerFn()
  .validator(Schema.toStandardSchemaV1(ChatId))
  .handler(({ data }) => findChat(data.id) ?? null);

/** Starts a chat from its first prompt. The chat page then streams the reply. */
export const startChat = createServerFn({ method: "POST" })
  .validator(Schema.toStandardSchemaV1(NewChat))
  .handler(({ data }) => {
    const chat = createChat(data.prompt.trim());

    return { id: chat.id };
  });
