import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import * as HttpEffect from "effect/http/HttpEffect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Layer from "effect/Layer";

import { websiteApi } from "./http/website";

const start = HttpEffect.fromWebHandler(
  async (request) => await handler.fetch(request)
);

// Listed instead of `*`, which would take `HEAD` before the router retries it as `GET`.
const fallbackMethods = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
] as const;

const pages = HttpRouter.addAll(
  fallbackMethods.map((method) => HttpRouter.route(method, "*", start))
);

// Effect serves the API, and TanStack Start renders every other request.
export const { handler: website } = HttpRouter.toWebHandler(
  Layer.mergeAll(websiteApi, pages),
  { disableLogger: true }
);

export default createServerEntry({
  fetch: async (request) => await website(request),
});
