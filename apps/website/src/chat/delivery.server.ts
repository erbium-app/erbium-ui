import type { StreamDurability } from "@tanstack/ai";
import { durableStream } from "@tanstack/ai-durable-stream";
import type { DurableStreamOffset } from "@tanstack/ai-durable-stream";
import { Config, Context, Effect, Layer, Option } from "effect";

/*
 * Where a run's events are logged as it streams, so a reader who reloads or loses the connection
 * rejoins it: a Durable Streams backend, through `@tanstack/ai-durable-stream`. Set
 * `DURABLE_STREAMS_URL` to a backend shared by every server process (Electric Cloud, the Caddy
 * server, or the Cloudflare one). Without it, development starts Electric's reference server in
 * memory, in this process.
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

export const DeliveryLive = Layer.effect(
  Delivery,
  Effect.gen(function* delivery() {
    const configured = yield* Config.option(
      Config.String("DURABLE_STREAMS_URL")
    );

    const server = Option.isSome(configured)
      ? configured.value
      : yield* localServer;

    yield* Effect.logInfo("Run delivery", { server });

    return {
      adapter: (request: Request) =>
        durableStream(request, { server, streamPrefix: "erbium-chat-runs" }),
    };
  })
);
