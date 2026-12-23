import { createFileRoute, notFound, rootRouteId } from "@tanstack/react-router";
import * as Effect from "effect/Effect";

import { callApi } from "@/http/client";

export const Route = createFileRoute(
  "/_app/w/$workspaceSlug/_chat/chats/$chatId"
)({
  loader: async ({ params }) => {
    const chat = await callApi((api) =>
      api.chats
        .find({
          params: { id: params.chatId, workspaceSlug: params.workspaceSlug },
        })
        .pipe(Effect.catchTag("NotFound", () => Effect.succeed(null)))
    );

    if (chat === null) {
      // Replaces the chat surface, so nothing can be sent to a chat that isn't there.
      // oxlint-disable-next-line typescript/only-throw-error
      throw notFound({ routeId: rootRouteId });
    }
  },
});
