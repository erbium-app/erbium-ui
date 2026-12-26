import {
  createComposerQueue,
  createComposerStash,
  useComposerSession,
} from "@erbium-ui/react/composer";
import type { ComposerMessage } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { useMemo } from "react";

import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

export default function ComposerFollowUpsExample() {
  const queue = useMemo(
    () => createComposerQueue<ComposerMessage<unknown>>(),
    []
  );

  const stash = useMemo(() => createComposerStash(), []);
  const { chat, prompts, send, steer } = useSimulatedChat();
  const session = useComposerSession({ chat, queue, send, steer });

  return (
    <div className="grid w-full max-w-lg gap-related">
      <output className="text-caption text-muted-foreground">
        {chat.status.type === "idle"
          ? "Idle"
          : `Replying to “${prompts.join("”, then “")}”`}
      </output>
      <Composer.Root
        scopeKey="follow-ups"
        label="Prompt"
        className="grid gap-related"
        attachments={{ upload: simulateUpload }}
        session={session}
      >
        <Composer.Queue stash={stash} />
        <Composer.Stash stash={stash} />
        <Composer.Frame>
          <Composer.Status />
          <Composer.DropOverlay />
          <Composer.Input placeholder="Ask, then ask again" />
          <Composer.Toolbar />
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>
    </div>
  );
}
