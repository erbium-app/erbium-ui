import { Context, Effect, Layer } from "effect";

import { FileNotFound } from "./errors";

/** The files the agent can see, open for one run. */
export class Workspace extends Context.Service<
  Workspace,
  {
    readonly list: Effect.Effect<readonly string[]>;
    readonly read: (path: string) => Effect.Effect<string, FileNotFound>;
  }
>()("Workspace") {}

const files = new Map([
  [
    "src/chat/agent.server.ts",
    `export async function* scriptedRun(input) {
  yield event("session.text.delta", { delta: "A scripted reply." });
}`,
  ],
  [
    "src/chat/store.server.ts",
    `export const createChat = (prompt) => {
  const chat = { id: crypto.randomUUID(), title: titleFrom(prompt) };
  chats.set(chat.id, chat);
  return chat;
};`,
  ],
  [
    "src/chat/runs.server.ts",
    `export const startRun = (input) => {
  const run = createRun(input.threadId);
  void drive(run, scriptedRun(input));
  return run;
};`,
  ],
]);

/*
 * A fixed set of files, opened when a run starts and closed when it ends: when it finishes,
 * fails or is stopped. Open a repository checkout or a sandbox here, and release it in the
 * finalizer, which runs even when a stopped run interrupts a tool midway.
 */
export const WorkspaceLive = Layer.effect(
  Workspace,
  Effect.acquireRelease(
    Effect.as(Effect.logInfo("Workspace opened"), {
      list: Effect.succeed([...files.keys()]),
      read: (path: string) => {
        const content = files.get(path);

        return content === undefined
          ? Effect.fail(new FileNotFound({ path }))
          : Effect.succeed(content);
      },
    }),
    () => Effect.logInfo("Workspace closed")
  )
);
