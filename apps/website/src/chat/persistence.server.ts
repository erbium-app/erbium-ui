import { memoryPersistence, reconstructChat } from "@tanstack/ai-persistence";

/*
 * Each chat's transcript, saved by `withPersistence` as its runs start and finish. The memory
 * backend lives on `globalThis`, so it survives hot reloads and is lost when the server restarts.
 * Replace it with a database adapter; see TanStack AI's "Build your own adapter".
 */

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumPersistence: ReturnType<typeof memoryPersistence> | undefined;
}

globalThis.erbiumPersistence ??= memoryPersistence();

export const persistence = globalThis.erbiumPersistence;

/**
 * A chat's saved transcript as the JSON `reconstructChat` answers with. It stays text on the way to
 * the page: `UIMessage` metadata is typed `unknown`, which a server function cannot promise to
 * serialize, so the page parses it once (`transcript.ts`).
 */
export const loadTranscript = async (threadId: string) => {
  const url = new URL("http://localhost/");

  url.searchParams.set("threadId", threadId);

  const response = await reconstructChat(persistence, new Request(url));

  return await response.text();
};
