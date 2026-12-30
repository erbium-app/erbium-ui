import { useComposerSession } from "@erbium-ui/react/composer";
import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { useMemo, useState } from "react";

import { ComputerSelect } from "#composer/examples/computer-select";
import { useSimulatedChat } from "#simulated-chat";
import { simulateUpload } from "#uploading";

const computers = [
  { id: "local", kind: "laptop", label: "My laptop", online: true },
  { id: "cloud", kind: "cloud", label: "Cloud chat", online: true },
  { id: "build", kind: "server", label: "Build server", online: false },
] as const;

export default function ComposerAgentExample() {
  const [computer, setComputer] = useState("local");
  const data = useMemo(() => ({ computer }), [computer]);
  const { chat, prompts, send } = useSimulatedChat();
  // Without a queue, the next task waits in the box until this one is done or stopped.
  const session = useComposerSession({ chat, send });

  return (
    <Composer.Root
      scopeKey="agent"
      data={data}
      label="Task"
      className="grid w-full max-w-lg min-w-0 gap-related"
      attachments={{ upload: simulateUpload }}
      session={session}
    >
      <Composer.Frame>
        <Composer.DropOverlay />
        <Composer.Status />
        <Composer.Input placeholder="What would you like to build?" />
        <Composer.Toolbar className="@container flex-wrap gap-y-tight">
          <Composer.Tools />
          <ComputerSelect
            className="max-w-32 @sm:max-w-44"
            computers={computers}
            value={computer}
            onValueChange={prompts.length === 0 ? setComputer : undefined}
          />
          <div className="ms-auto flex shrink-0 items-center gap-related">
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
