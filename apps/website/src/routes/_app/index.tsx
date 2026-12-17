import {
  createFileRoute,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";

import { Composer } from "@/components/composer";
import {
  composerTransition,
  continueChat,
  watchPlace,
} from "@/components/continuation";
import { callApi } from "@/http/client";

const NewChat = () => {
  const navigate = useNavigate();
  const router = useRouter();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-section p-6">
      <h1 className="text-title text-balance">What should the agent do?</h1>
      <Composer
        autoFocus
        lockWhileSending
        onSubmit={async (prompt) => {
          const stayed = watchPlace(router.history);

          const { id } = await callApi((api) =>
            api.chats.start({ payload: { prompt } })
          );

          const chat = {
            params: { chatId: id },
            to: "/chats/$chatId",
          } as const;

          // Load first: the page holds still while a view transition waits for its route.
          await router.preloadRoute(chat);

          // Sending must not pull back a reader who has moved on. The chat list still gains it.
          if (!stayed()) {
            await router.invalidate();

            return;
          }

          continueChat({ chatId: id, prompt });
          await navigate({ ...chat, viewTransition: composerTransition });
        }}
      />
    </div>
  );
};

export const Route = createFileRoute("/_app/")({
  component: NewChat,
  staticData: { crumb: "New chat" },
});
