import type { StreamDurability } from "@tanstack/ai";
import { durableStream } from "@tanstack/ai-durable-stream";
import type {
  DurableStreamOffset,
  DurableStreamOptions,
} from "@tanstack/ai-durable-stream";
import { Config, Context, Effect, Layer, Option } from "effect";

/*
 * Where a run's events are logged as it streams, so a reader who reloads or loses the connection
 * rejoins it: a Durable Streams backend, through `@tanstack/ai-durable-stream`. Every server
 * process must reach the same backend.
 *
 * - `DURABLE_STREAMS_URL` names a backend by URL: Electric Cloud, the Caddy server or the
 *   Cloudflare Worker.
 * - On Cloudflare Workers, provide `deliveryLayer({ fetch })` with the backend's service binding
 *   instead; see `docs/cloudflare-durable-streams.md`.
 * - In development, without either, Electric's reference server runs in memory in this process.
 */

/** The durability adapter for one chat request. */
export type Durable = (
  request: Request
) => StreamDurability<DurableStreamOffset>;

export class Delivery extends Context.Service<
  Delivery,
  { readonly adapter: Durable }
>()("Delivery") {}

const localPort = 4437;

declare global {
  // oxlint-disable-next-line no-var -- a global declaration is how `globalThis` gains a property.
  var erbiumStreams: Promise<string> | undefined;
}

/*
 * The reference server, started once per process. It lives on `globalThis`, so a hot reload
 * reuses it instead of claiming its port again. Its logs are lost when the process stops.
 */
const localServer = Effect.promise(async () => {
  globalThis.erbiumStreams ??= (async () => {
    const { DurableStreamTestServer } = await import("@durable-streams/server");
    const server = new DurableStreamTestServer({ port: localPort });

    await server.start();

    return server.url;
  })();

  return await globalThis.erbiumStreams;
});

// Each run's log is one stream under this prefix.
const streamPrefix = "erbium-chat-runs";

/** Delivery to a given backend: a `server` URL, or a `fetch` such as a service binding's. */
export const deliveryLayer = (
  backend: Pick<DurableStreamOptions, "fetch" | "headers" | "server">
) =>
  Layer.succeed(Delivery, {
    adapter: (request) => durableStream(request, { ...backend, streamPrefix }),
  });

/** Delivery to `DURABLE_STREAMS_URL`, or to the in-process server in development. */
export const DeliveryLive = Layer.unwrap(
  Effect.gen(function* delivery() {
    const configured = yield* Config.option(
      Config.String("DURABLE_STREAMS_URL")
    );

    if (Option.isSome(configured)) {
      return deliveryLayer({ server: configured.value });
    }

    // A build never starts the reference server: it needs Node, and keeps its logs in memory.
    if (!import.meta.env.DEV) {
      return yield* Effect.die(
        new Error("Set DURABLE_STREAMS_URL, or provide deliveryLayer().")
      );
    }

    const server = yield* localServer;

    yield* Effect.logInfo("Run delivery", { server });

    return deliveryLayer({ server });
  })
);
