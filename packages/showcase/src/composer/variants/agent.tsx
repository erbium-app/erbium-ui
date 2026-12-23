import { Composer } from "@erbium/ui/blocks/composer";
import { ContextMeter } from "@erbium/ui/blocks/context-meter";
import { Icon } from "@erbium/ui/components/icon";
import { InputGroupButton } from "@erbium/ui/components/input-group";
import { useState } from "react";

import { simulateUpload } from "#uploading";

export default function ComposerAgentExample() {
  const [submitted, setSubmitted] = useState("");

  return (
    <Composer.Root
      scopeKey="agent"
      label="Task"
      className="grid w-full max-w-lg min-w-0 gap-related"
      attachments={{ upload: simulateUpload }}
      onSubmit={({ markdown }) => {
        setSubmitted(markdown);
      }}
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
          <ContextMeter used={82_000} limit={200_000} className="ms-auto" />
          <Composer.Submit className="ms-0 rounded-full">
            <Icon name="arrow-up" />
          </Composer.Submit>
        </Composer.Toolbar>
      </Composer.Frame>
      <Composer.FileErrors />
      <Composer.Error />
      <output className="text-caption wrap-anywhere whitespace-pre-wrap empty:hidden">
        {submitted}
      </output>
    </Composer.Root>
  );
}
