# Durable chat runs on Cloudflare

This guide is the plan for the standalone chat agent project on Cloudflare Workers. There, a reader who reloads, loses the connection or opens a second tab rejoins a run while it streams, and Stop ends a run from any process.

The website itself runs in one process, as TanStack AI's `persistent-chat` example does: runs start on the server (`src/chat/runs.server.ts`), log to `memoryStream` and stop through a map of live runs. The Durable Streams setup this guide starts from, with `src/chat/delivery.server.ts` and the cross-process Stop, is in commit `c9e2f31c`.

This guide covers:

1. What TanStack AI provides for durable runs, and what it leaves to the application.
2. How the website used it, and what was learned getting there.
3. Which Durable Streams server to run on Cloudflare, since TanStack AI ships none.
4. Every step for the full integration on Cloudflare Workers, with a checklist.

## In short

- TanStack AI provides the whole durable-run pipeline: a run log, rejoin, persistence, and Stop. It does **not** provide a Durable Streams server, the storage behind persistence on Cloudflare, or a reaper for runs whose process died.
- `@tanstack/ai-durable-stream` speaks the open Durable Streams protocol, so any conforming server works. The website logged runs through it until it went back to one process.
- On Cloudflare, mount `@durable-streams/server-cloudflare` in the website's own Worker and hand its handler to `deliveryLayer({ fetch })`. Streamsy is the alternative if Effect-native Durable Object storage is also wanted.
- Drive each run from a Durable Object per chat. Move the transcript, run records and chat list to Durable Object or D1 storage. Add an alarm that ends dead runs.

## What TanStack AI provides

### The pieces

| Package | Piece | What it does | Website |
| :-- | :-- | :-- | :-- |
| `@tanstack/ai` | `chat` | Runs the model and tools, and streams AG-UI events | Via `AI.chat` |
| `@tanstack/ai` | `chatParamsFromRequestBody` | Reads the `RunAgentInput` that `useChat` posts: messages, `threadId`, `runId`, `resume` | Yes |
| `@tanstack/ai` | `toServerSentEventsResponse(stream, { durability })` | Appends each batch of events to the run log before it sends them. The run keeps writing after the reader leaves | Yes |
| `@tanstack/ai` | `resumeServerSentEventsResponse({ adapter })` | Replays a run's log from an offset, without running the model | Yes |
| `@tanstack/ai` | `memoryStream(request)` | A run log in process memory, for one process. Replaced by `durableStream` | No longer |
| `@tanstack/ai` | `RUN_CANCEL_REASON` | The abort reason that marks an abort as Stop, not a disconnect | Yes |
| `@tanstack/ai` | `requestRunCancel`, `wasCancelRequested` | Record Stop on the run record, and read it back, so a process that isn't driving the run can stop it | Yes |
| `@tanstack/ai-durable-stream` | `durableStream(request, options)` | The run log in a Durable Streams server. Options: `server`, `fetch`, `headers`, `streamPrefix`; `batch` goes on `durability` | Yes |
| `@tanstack/ai-persistence` | `withPersistence(persistence)` | Saves the transcript, the run record and pending approvals as a run starts, streams and ends | Yes |
| `@tanstack/ai-persistence` | `reconstructChat(persistence, request, { authorize })` | Answers `useChat`'s load: the saved transcript, any run still going and any approval it waits on | Yes |
| `@tanstack/ai-persistence` | `memoryPersistence()` | Stores in process memory: `messages`, `runs`, `interrupts`, `activities` and more | Yes, for now |
| `@tanstack/ai-persistence` | `testkit` conformance suite | Checks a custom persistence adapter against the contract | For step 4 |
| `@tanstack/ai-client`, `-react` | `useChat({ persistence: true })`, `fetchServerSentEvents(url, { cancelUrl })` | Loads a chat, rejoins a live run (`joinRun`), reconnects with `Last-Event-ID`, and posts Stop to `cancelUrl` | Yes |
| `@tanstack/ai-effect` | `AI.chat`, `AI.serverTool`, `AI.summarize` | The same calls as Effect streams and effects, with tools that use Effect services | Yes |
| `@tanstack/ai-sandbox-cloudflare` | `SandboxCoordinator`, `ChatSandboxCoordinator` | A Durable Object that runs `chat()` for a sandboxed agent. See [TanStack's own Durable Object](#tanstacks-own-durable-object) | No |

### How a durable run flows

1. `useChat` posts to `POST /api/chat` with a new `runId` in the body and the `X-Run-Id` header.
2. The server runs `chat()` and returns `toServerSentEventsResponse` with a `durableStream` adapter. Each event batch is appended to the stream `streams/<prefix>/<runId>` first, then sent with its offset as the SSE `id:`.
3. The reader leaves (reload, dropped connection, closed tab). Only the response ends; the run keeps writing to the log.
4. A reload loads the chat (`GET /api/chat?threadId=…`). `reconstructChat` reports the active run, and `useChat` joins it with `GET /api/chat?runId=…&offset=-1`, which replays the log and then follows it live. A dropped connection reposts with `Last-Event-ID` instead, and the server replays from that offset.
5. Stop posts `{ runId, threadId }` to the cancel URL. The server records the cancel and aborts the run with `RUN_CANCEL_REASON`, which `withPersistence` saves as a stop, not a failure.

### What TanStack AI leaves to the application

| Gap | Why | Where this guide covers it |
| :-- | :-- | :-- |
| A Durable Streams server | `@tanstack/ai-durable-stream` is a client. TanStack's docs point to the Durable Streams project's backends | [Choose a server](#choose-a-durable-streams-server) |
| Keeping a run alive | The runtime decides how long work may outlive a request | [Step 3](#3-drive-each-run-from-a-durable-object) |
| Persistence storage | Only `memoryPersistence` ships. Other storage is an adapter you write | [Step 4](#4-move-state-to-shared-storage) |
| Ending runs that died | "This belongs to the durability service or the deployment" (TanStack's resumable-streams docs) | [Step 6](#6-end-runs-whose-process-died) |
| Ids for tool steps | A provider must name the message a tool call belongs to | [Step 7](#7-models) |
| Who may read or stop a chat | `reconstructChat` takes `authorize`. The rest is the application's | [Step 8](#8-authorization) |

## Where the website stood

As of commit `c9e2f31c`, before the website went back to one process:

| Concern | File | Today |
| :-- | :-- | :-- |
| HTTP | `src/http/api.ts`, `website.ts` | Effect `HttpApi`, served by `HttpRouter.toWebHandler` in `src/server.ts` |
| Run log | `src/chat/delivery.server.ts` | `durableStream` through the `Delivery` service |
| Run log server (dev) | `src/chat/delivery.server.ts` | `@durable-streams/server` in memory on port 4437, or `DURABLE_STREAMS_URL` |
| Transcript, run record | `src/chat/persistence.server.ts` | `memoryPersistence()` on `globalThis` |
| Chat list | `src/chat/store.server.ts` | A `Map` on `globalThis` |
| Stop | `src/chat/runs.server.ts` | Run record (`requestRunCancel`), plus an in-process abort and a 1 s record check |
| Run lifetime | `src/http/website.ts` | `Stream.toAsyncIterableEffect` gives the run its own scope, so it outlives the request |
| Per-run services | `src/chat/workspace.server.ts` | `WorkspaceLive`, opened and closed with each run |
| Chat title | `src/chat/titles.server.ts` | `AI.summarize` in a detached fiber after `POST /api/chats` |
| Model | `src/chat/agent.server.ts` | Scripted `AgentModel` that names its tool steps |

`Delivery` picks the run log's server once, when the API layer is built:

- `DURABLE_STREAMS_URL` set: that server.
- Not set, in development: Electric's reference server, started in this process.
- Not set, in a build: the layer fails with "Set DURABLE_STREAMS_URL, or provide deliveryLayer()". The reference server needs Node, so builds never include it.
- `deliveryLayer({ server | fetch | headers })` gives any other backend, such as a Worker's in-process streams handler.

### What was verified

In Chrome, against the in-process reference server and against Streamsy's memory server, with no code changes between them:

- A reload mid-reply rejoins the run, and the reply finishes in place.
- A second tab opened mid-run joins it live, and both tabs end with the same transcript.
- Stop ends the run on the server. After a reload nothing is still working.
- Each turn saves one step (thinking and three tool calls) and one reply, with no duplicates.
- Each run's workspace opens and closes once, and the summarized title replaces the first line.

Not verified: a Stop that reaches a process other than the driving one (there is one dev process), and anything on workerd or a deployed Worker.

### What we learned

- **`durableStream` requires a run id.** It reads `X-Run-Id` or `?runId`, and throws without one. `memoryStream` didn't. A saved-chat load names no run, so `GET /api/chat` builds the adapter only when the query has `runId`.
- **A tool step needs a fixed message id.** Without `parentMessageId` on `TOOL_CALL_START`, the server and every browser make up their own id for the step. A reader who rejoined then kept the step twice, once from the saved chat and once from the replay, and its next request saved both. `AgentModel` now names each tool step `<runId>-step-<n>`.
- **Don't save streaming snapshots.** `withPersistence`'s `snapshotStreaming` saves partial replies, which a rejoin replays a second time. The cost: a stopped reply's partial text isn't saved, though its prompt is.
- **A disconnect is not a Stop.** A reload and a Stop close the same connection, so Stop must arrive separately, at the cancel URL. Record it on the run record (any process reads it) and abort locally (the fast path).
- **The server must return `Stream-Next-Offset`** on create, append and close. The adapter fails with `DurableStreamError` rather than guess.
- **`durableStream` has no `upsert`.** Its offsets embed a cursor that the server assigns. Nothing in the website needs `upsert`.
- **The log is not the chat.** It answers "what did this run stream?", for one run. The transcript belongs to persistence.

## Choose a Durable Streams server

### TanStack's own Durable Object

`@tanstack/ai-sandbox-cloudflare` exports `ChatSandboxCoordinator` (from `./agent`), a Durable Object that runs `chat()`, keeps its own run log, serves a WebSocket tail with a resume cursor, and arms a watchdog alarm. It is not a Durable Streams server, and doesn't fit this website:

- It is built around a Cloudflare Sandbox container where the agent executes.
- Its log and WebSocket tail are its own, so `durableStream`, the SSE rejoin and `GET /api/chat?runId=…` don't work with it.
- Its source notes it is "not runtime-verified in this repo".

Its design is still the model for steps 3 and 6: a Durable Object drives the run, keeps itself alive with `ctx.waitUntil` until the run ends, and an alarm watches for a run that stalls.

### Servers that speak the protocol

| Server | From | Version | What it gives |
| :-- | :-- | :-- | :-- |
| `@durable-streams/server-cloudflare` | The Durable Streams project (Electric) | 0.1.1, August 2026 | A library mounted in your Worker. One Durable Object per stream, SQLite, alarms for expiry. Passes the full conformance suite (326 tests) |
| Streamsy (`@streamsy/cloudflare`) | One maintainer | 0.17.0 | Effect 4.2 hosts: a Worker router and Durable Objects with SQLite, plus projections, views and an alarm scheduler (`Wakeups`) |
| `@durable-streams-cloudflare/core` | Community | 0.8.0, February 2026 | A Worker per stream server with R2 for older segments, and a deploy CLI |

### Recommendation

Use `@durable-streams/server-cloudflare`, mounted in the website's own Worker. It comes from the protocol's owners, does only what the run log needs, and its `chat-cloudflare` example runs a TanStack Start app and the server in one Worker, which is this website's shape.

Choose Streamsy instead if its other parts are wanted too: Effect-native Durable Object storage for the transcript and chat list (step 4) and `Wakeups` for the reaper (step 6). Its API matches the website's Effect code. It is a younger, single-maintainer dependency.

Either way the website talks only the protocol, through `deliveryLayer`, so changing servers is a wiring change, not a code change.

Not a fit: the `chat-cloudflare` example's own transport, `@durable-streams/tanstack-ai-transport` (posts return 202 and the browser reads the stream through a proxy). The website keeps TanStack's resumable streams, which `useChat` uses directly. Take the example's Worker setup, not its transport.

## The full integration

### 1. Run the website as a Worker

- Build with the [Cloudflare Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/) so `vp dev` runs the Worker in workerd, with local Durable Objects.
- Keep `src/server.ts` as the Worker entry. Its default export is already a `fetch` handler, and `HttpRouter.toWebHandler` runs on Workers. Keep the handler in module scope so every request in an isolate reuses it.
- Enable `nodejs_compat`. Effect's `Config` reads `process.env`, which Workers fill from vars and secrets on recent compatibility dates. Otherwise give the layers a `ConfigProvider` built from `env`.

### 2. Mount the Durable Streams server in the same Worker

```ts
// src/server.ts
export { StreamObject } from "@durable-streams/server-cloudflare";
```

```ts
import { createStreamsHandler } from "@durable-streams/server-cloudflare";
// src/chat/streams.server.ts
import { env } from "cloudflare:workers";

// Only the website's own server calls it, so it needs no auth and no CORS.
const streams = createStreamsHandler({ auth: () => undefined, cors: false });

/** Sends a stream request to the Durable Objects in this Worker, without a network hop. */
export const streamsFetch: typeof fetch = async (input, init) =>
  await streams(new Request(input, init), env);
```

```jsonc
// wrangler.jsonc
{
  "compatibility_flags": ["nodejs_compat"],
  "durable_objects": {
    // The server requires the name STREAMS.
    "bindings": [{ "name": "STREAMS", "class_name": "StreamObject" }],
  },
  "migrations": [{ "tag": "v1", "new_sqlite_classes": ["StreamObject"] }],
}
```

Then provide `Delivery` from it instead of `DeliveryLive`:

```ts
import { deliveryLayer } from "@/chat/delivery.server";
import { streamsFetch } from "@/chat/streams.server";

const delivery = deliveryLayer({ fetch: streamsFetch });
```

- Don't route `/streams/*` to the handler from the public Worker. The raw protocol lets a caller create, append to, read and delete any stream. Readers already replay through `GET /api/chat?runId=…`, which the website authorizes.
- A Worker can't fetch its own hostname, so call the handler in process as above rather than through `DURABLE_STREAMS_URL`.
- With Streamsy instead: export a `StreamsyObject` with `Http.routes` under `/streams`, use its `router` with `Placement.byStream()`, and pass `fetch` the same way.
- For a backend in another Worker, bind it as a service (`"services": [{ "binding": "DURABLE_STREAMS", "service": "…" }]`) and pass `env.DURABLE_STREAMS.fetch.bind(…)`.

`websiteApi` provides `DeliveryLive` today. Give `src/http/website.ts` a way to take the delivery layer, for example by exporting the API layer without `Delivery` and providing it in `src/server.ts`, so development keeps `DeliveryLive` and the Worker uses `streamsFetch`.

### 3. Drive each run from a Durable Object

A Worker's work can end with its request. `ctx.waitUntil` (or `waitUntil` from `cloudflare:workers`) keeps it going only about 30 seconds after the response ends. An agent run must outlive its readers for minutes. The `chat-cloudflare` example relies on `waitUntil`, which suits short replies only.

- Add a `ChatRuns` Durable Object, one per chat: `env.CHAT_RUNS.idFromName(threadId)`.
- Forward `POST /api/chat` and `POST /api/chat/cancel` to it. It runs what `run` and `cancelRun` do today, and returns the SSE response. Register the run's completion with `this.ctx.waitUntil`, as TanStack's `SandboxCoordinator` does, so the object stays alive until the run ends.
- Every request for a chat now reaches the same object, so the in-process abort always finds the run, an early Stop included. Keep `requestRunCancel` for the record, and drop the one-second record check.
- `GET /api/chat` (saved chat and replay) doesn't need the object. Any isolate can serve it from storage and from the stream server.
- The object provides `WorkspaceLive` per run, as `Stream.provide` does today.

### 4. Move state to shared storage

| In memory today | On Cloudflare |
| :-- | :-- |
| `memoryPersistence()`: `messages`, `runs`, `interrupts` | A persistence adapter over the `ChatRuns` object's SQLite, or D1 |
| `store.server.ts` chat map | A D1 table, or a chat-index object |
| `runs.server.ts` maps | Fields of the `ChatRuns` object |
| Run log | The Durable Streams server. Store chunks nowhere else |

- **Persistence adapter:** implement the stores that `withPersistence` and `reconstructChat` use: `messages`, `runs` (`createOrResume`, `update`, `get`, `findActiveRun`) and `interrupts`. Check it with `@tanstack/ai-persistence`'s conformance test kit. With the `ChatRuns` object's SQLite, a chat's state lives next to the run that changes it. D1 suits queries across chats.
- **Chat list:** a `chats` table with `id`, `title` and `updatedAt`. `listChats`, `findChat`, `createChat`, `touchChat` and `renameChat` become Effects over it.
- **Run record reads:** `reconstructChat` reads `findActiveRun` on every load, so it must see writes from the object at once. Durable Object storage does; with D1, keep reads on the primary.

### 5. Background work

`POST /api/chats` titles a chat in a detached fiber. On Workers, run it with `ctx.waitUntil(Effect.runPromise(titleChat(id, prompt)))`, or in the `ChatRuns` object. Its 5-second timeout fits inside `waitUntil`.

### 6. End runs whose process died

A Durable Object can be evicted or restarted mid-run, and a dead producer can't close its log. Without a reaper, a reader who rejoins waits for events that never come, and the chat shows a run that never ends.

1. When a run starts, set an alarm (with Streamsy, a `Wakeup`) a little past the longest expected run, and push it back while the run writes.
2. When it fires and the run record is still `running`, mark the run `aborted` and close its stream, so readers see the run end.
3. Clear it when the run ends.

With Streamsy's objects, don't call `setAlarm` yourself; its scheduler owns the alarm.

### 7. Models

Replace `agentModel` and `titleModel` with provider adapters, for example `@tanstack/ai-cloudflare` for Workers AI and AI Gateway, or `@tanstack/ai-anthropic`. Check that the adapter sets `parentMessageId` on tool calls (Anthropic and Gemini do). If it doesn't, wrap it as `AgentModel` does, or rejoined steps repeat.

### 8. Authorization

- `reconstructChat`'s `authorize` checks only that the chat exists. Check its owner once chats belong to users.
- Check the owner of `runId` and `threadId` on `GET /api/chat?runId=…` and on cancel too, since a run id alone replays a log.
- Keep the stream server internal (step 2). If it must be public, set `AUTH_TOKEN` or pass an `auth` hook to `createStreamsHandler`.

## Checklist

- [ ] Website builds and runs as a Worker with the Cloudflare Vite plugin and `nodejs_compat`.
- [ ] `StreamObject` exported, bound as `STREAMS`, with its SQLite migration.
- [ ] `Delivery` provided from `deliveryLayer({ fetch: streamsFetch })`; `/streams/*` not public.
- [ ] `ChatRuns` Durable Object drives runs and receives Stop, keyed by `threadId`.
- [ ] Persistence adapter for `messages`, `runs` and `interrupts`, passing the conformance kit.
- [ ] Chat list in D1 or an index object.
- [ ] Titles run under `waitUntil` or in the object.
- [ ] Alarm reaper ends runs whose producer died.
- [ ] Provider adapters set `parentMessageId` on tool calls.
- [ ] Owner checks on load, replay and cancel.
- [ ] On the deployed Worker: reload mid-run, second tab, Stop from another tab, and a run that outlives every reader.

## References

- TanStack AI: Resumable Streams overview and advanced docs (`durableStream` options, Cloudflare, process death), Persistence ("Build your own adapter").
- `@tanstack/ai-durable-stream` README.
- `@durable-streams/server-cloudflare` README, and `examples/chat-cloudflare` in `github.com/durable-streams/durable-streams`.
- Streamsy: [streamsy.dev](https://streamsy.dev), "Run on Cloudflare" and "Schedule work with alarms".
