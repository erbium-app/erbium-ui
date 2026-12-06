import { createServerEntry } from "@tanstack/react-start/server-entry";
import * as HttpRouter from "effect/http/HttpRouter";
import * as Layer from "effect/Layer";

import { pages } from "./http/pages";
import { isScannerPath } from "./http/scanner-paths";
import { withSecurityHeaders } from "./http/security-headers";
import { siteApi } from "./http/site";

// Effect routes the request, and TanStack Start is the fallback route.
const { handler } = HttpRouter.toWebHandler(Layer.mergeAll(siteApi, pages), {
  disableLogger: true,
});

export default createServerEntry({
  fetch: async (request) => {
    if (isScannerPath(new URL(request.url).pathname)) {
      return withSecurityHeaders(new Response(null, { status: 404 }));
    }

    return withSecurityHeaders(await handler(request));
  },
});
