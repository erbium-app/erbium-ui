import { useComposerSession } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { Icon } from "@erbium/ui/components/icon";
import { InputGroupButton } from "@erbium/ui/components/input-group";

import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

export default function ComposerAgentExample() {
  const { chat, prompts, send } = useSimulatedChat();
  // Without a queue, the next task waits in the box until this one is done or stopped.
  const session = useComposerSession({ chat, send });

  return (
    <Composer.Root
      scopeKey="agent"
      label="Task"
      className="grid w-full max-w-lg min-w-0 gap-related"
      attachments={{ upload: simulateUpload }}
      session={session}
    >
      <Composer.Frame>
        <Composer.DropOverlay />
        <Composer.Status />
        <Composer.Input placeholder="What would you like to build?" />
        <Composer.Toolbar>
          <Composer.Attach
            render={<InputGroupButton size="icon-sm" />}
            aria-label="Attach files"
          >
            <Icon name="plus" />
          </Composer.Attach>
          <div className="ms-auto flex items-center gap-related">
            <ContextMeter used={82_000} limit={200_000} />
            <Composer.Submit />
          </div>
        </Composer.Toolbar>
      </Composer.Frame>
      <Composer.FileErrors />
      <Composer.Error />
      <output className="text-caption wrap-anywhere whitespace-pre-wrap empty:hidden">
        {prompts.join("\n")}
      </output>
    </Composer.Root>
  );
}
