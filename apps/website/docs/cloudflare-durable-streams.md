# Durable chat runs on Cloudflare

The website's agent runs are durable. A reader who reloads, loses the connection or opens a second tab rejoins a run while it streams, and Stop ends a run from any tab. This guide lists what the main application needs so that this still holds on Cloudflare Workers.

## How a run works today

| Concern | Where | Development backing |
| :-- | :-- | :-- |
| Run log (delivery) | `src/chat/delivery.server.ts` | Electric's reference server, in process |
| Transcript, run record | `src/chat/persistence.server.ts` | `memoryPersistence()` on `globalThis` |
| Chat list | `src/chat/store.server.ts` | A `Map` on `globalThis` |
| Stop | `src/chat/runs.server.ts` | Run record plus an in-process abort |
| Chat title | `src/chat/titles.server.ts` | A forked fiber after `POST /api/chats` |
| HTTP | `src/http/website.ts` | Effect `HttpApi`, served by `src/server.ts` |

A run is an `AI.chat` stream. `toServerSentEventsResponse` appends each batch of events to the run's log in Durable Streams before it sends them, and keeps writing after the reader leaves. `GET /api/chat?runId=…&offset=…` replays the log. `withPersistence` saves the transcript and the run record. Stop calls `requestRunCancel`, which marks the run record, and aborts the run if it runs in the same process. The process that drives a run reads its record every second, so a Stop that reached another process still ends it.

Everything held in memory has to move to shared storage on Workers: isolates don't share memory, and one can be evicted between requests.

## 1. Deploy the Durable Streams backend

[Durable Streams](https://durablestreams.com) ships a Workers backend that keeps each stream in a Durable Object. It speaks the protocol `@tanstack/ai-durable-stream` uses, so no other adapter is needed.

- Deploy it as its own Worker.
- Bind it to the website's Worker as a service binding named `DURABLE_STREAMS`. Calls then stay on Cloudflare's network, and the binding authorizes them, so no token is needed.

```jsonc
// wrangler.jsonc (website)
{
  "services": [{ "binding": "DURABLE_STREAMS", "service": "durable-streams" }],
}
```

If the backend lives elsewhere, set `DURABLE_STREAMS_URL` to its URL instead, and pass credentials with `headers` in `deliveryLayer`.

## 2. Provide delivery from the binding

`DeliveryLive` reads `DURABLE_STREAMS_URL`. In a build without it, it stops with an error, because the development server needs Node. On Workers, provide `Delivery` from the binding when the request's `env` is known:

```ts
import { deliveryLayer } from "@/chat/delivery.server";

const delivery = (env: Env) =>
  deliveryLayer({
    fetch: env.DURABLE_STREAMS.fetch.bind(env.DURABLE_STREAMS),
  });
```

`websiteApi` currently provides `DeliveryLive` itself. Build the API layer from `env` once per isolate, for example `makeWebsiteApi(env)`, and keep `HttpRouter.toWebHandler`'s handler in module scope so every request in the isolate reuses it.

Effect's `Config` reads `process.env`. Either enable `nodejs_compat` with a compatibility date that fills `process.env` from bindings, or give the layer a `ConfigProvider` built from `env`.

## 3. Drive each run from a Durable Object

A Worker's request can end when its response ends. A durable run must outlive its reader, and `ctx.waitUntil` gives it only about 30 seconds more. Drive runs from a Durable Object instead:

- Add a `ChatRuns` Durable Object, one per chat: `env.CHAT_RUNS.idFromName(threadId)`.
- Forward `POST /api/chat` and `POST /api/chat/cancel` to that object. It runs the code that `run` and `cancelRun` hold today, and returns the Server-Sent Events response. The object stays alive while the run writes to the log.
- Since every request for a chat reaches the same object, the in-process abort in `runs.server.ts` always finds the run, and so does an early Stop. Keep `requestRunCancel` for the run record, but the one-second record check can go.
- Replays (`GET /api/chat?runId=…`) and saved-chat loads don't need the object. Any isolate can serve them from Durable Streams and from storage.

## 4. Move state to shared storage

| In memory today | On Cloudflare |
| :-- | :-- |
| `memoryPersistence()` (messages, runs, interrupts) | A persistence adapter over D1, or the `ChatRuns` object's SQLite storage |
| `store.server.ts` chat map | A D1 table, read by `GET /api/chats` |
| `runs.server.ts` maps | Fields of the `ChatRuns` object |

- **Persistence:** write the adapter against TanStack AI's persistence contract ("Build your own adapter"). `@tanstack/ai-persistence`'s conformance test kit checks it. The stores the website uses are `messages`, `runs` and `interrupts`. `reconstructChat` and `withPersistence` take the adapter unchanged.
- **Chat list:** a `chats` table with `id`, `title` and `updatedAt`. `listChats`, `findChat`, `createChat`, `touchChat` and `renameChat` become Effects over D1.
- **Run log:** Durable Streams keeps it. Don't store chunks anywhere else. The log answers "what did this run stream?", and persistence answers "what was said?".

## 5. Background work

`POST /api/chats` titles a chat in a fiber that outlives the request (`Effect.forkDetach`). On Workers, run it with `ctx.waitUntil(Effect.runPromise(titleChat(id, prompt)))`, or in the `ChatRuns` object. Its 5-second timeout already fits inside `waitUntil`.

## 6. Process death

A Durable Object can be evicted or restarted mid-run, and a dead producer can't close its log. Without a reaper, a reader who rejoins waits for events that never come. Use the object's alarm:

1. When a run starts, set an alarm a little past the longest run, and renew it while the run writes.
2. When the alarm fires and the run record is still `running`, mark it `aborted` and close the run's log, so readers see the run end.
3. Clear the alarm when the run ends.

## 7. Models

Replace `agentModel` and `titleModel` with provider adapters. Real providers name the message a tool call belongs to (`parentMessageId`), which keeps steps from repeating when a reader rejoins. The scripted `AgentModel` adds that name itself, so it is the reference for any adapter that doesn't.

## Checklist

- [ ] Durable Streams Worker deployed and bound as `DURABLE_STREAMS`.
- [ ] `Delivery` provided from the binding, not `DeliveryLive`'s development server.
- [ ] `ChatRuns` Durable Object drives runs and receives Stop, keyed by `threadId`.
- [ ] Persistence adapter over D1 or Durable Object storage, passing the conformance kit.
- [ ] Chat list in D1.
- [ ] Titles run under `ctx.waitUntil` or in the object.
- [ ] Alarm reaper ends runs whose producer died.
- [ ] Reload mid-run, second tab and Stop verified against the deployed Worker.
