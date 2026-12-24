import { useComposerSession } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";

import { ModelSelector } from "#select/examples/select-models";
import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

export default function ComposerModelExample() {
  const { chat, prompts, send } = useSimulatedChat();
  const session = useComposerSession({ chat, send });

  return (
    <div className="grid w-full max-w-lg gap-related">
      <Composer.Root
        className="grid gap-related"
        label="Task"
        scopeKey="model"
        session={session}
        attachments={{ upload: simulateUpload }}
      >
        <Composer.Frame>
          <Composer.DropOverlay />
          <Composer.Status />
          <Composer.Input placeholder="Ask anything" />
          <Composer.Toolbar>
            <Composer.Tools />
            <ModelSelector className="-ms-2" />
            <div className="ms-auto flex items-center gap-related">
              <ContextMeter used={82_000} limit={200_000} />
              <Composer.Submit />
            </div>
          </Composer.Toolbar>
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>
      <output className="text-caption wrap-anywhere whitespace-pre-wrap empty:hidden">
        {prompts.join("\n")}
      </output>
    </div>
  );
}
