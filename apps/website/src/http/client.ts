import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import * as Effect from "effect/Effect";
import * as HttpApiClient from "effect/http-api/HttpApiClient";
import * as FetchHttpClient from "effect/http/FetchHttpClient";

import { WebsiteApi } from "./api";
import { forwardCredentials } from "./forward-credentials";

/*
 * The browser calls the API over the network. While the server renders a page, its loaders call
 * the same handler in-process, so they need no origin and make no request. The visitor's cookies
 * go with it, so an endpoint sees the same session as a call from their browser.
 */
const transport = createIsomorphicFn()
  .server(() => ({
    // Never resolved: the request goes straight to the handler.
    baseUrl: "https://website.internal",
    fetch: (async (input, init) => {
      const { website } = await import("@/server");

      return await website(
        forwardCredentials(new Request(input, init), getRequest().headers)
      );
    }) satisfies typeof globalThis.fetch,
  }))
  .client(() => ({
    baseUrl: globalThis.location.origin,
    fetch: globalThis.fetch,
  }));

/** Runs a call to the website's HTTP API, with its typed client. */
export const callApi = async <A, E>(
  call: (client: HttpApiClient.ForApi<typeof WebsiteApi>) => Effect.Effect<A, E>
) => {
  const { baseUrl, fetch } = transport();

  return await Effect.runPromise(
    HttpApiClient.make(WebsiteApi, { baseUrl }).pipe(
      Effect.flatMap(call),
      Effect.provide(FetchHttpClient.layer),
      Effect.provideService(FetchHttpClient.Fetch, fetch)
    )
  );
};
