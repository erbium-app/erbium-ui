import { Composer } from "@erbium/ui/blocks/composer";
import { useState } from "react";

import { simulateUpload } from "#uploading";

const rules = { accept: "image/*", maxSize: 20_000_000 };

export default function DropzoneComposerExample() {
  const [sent, setSent] = useState(0);

  return (
    <div className="flex w-full max-w-lg flex-col gap-related">
      <Composer.Root
        scopeKey="draft-1"
        label="Prompt"
        attachments={{ ...rules, upload: simulateUpload, target: "page" }}

        allowAttachmentsOnly
        onSubmit={() => {
          setSent((count) => count + 1);
        }}
      >
        <Composer.Frame>
          <Composer.Beam />
          <Composer.Status />
          <Composer.Attachments />
          <Composer.Input placeholder="Drop an image, then type @ to mention it" />
          <Composer.Suggestions label="Images" />
          <Composer.Toolbar>
            <Composer.Attach>Attach images</Composer.Attach>
            <Composer.Submit />
          </Composer.Toolbar>
          <Composer.DropOverlay>Drop images to attach</Composer.DropOverlay>
        </Composer.Frame>
        <Composer.FileErrors />
        <Composer.Error />
      </Composer.Root>

      <output className="text-metadata text-muted-foreground">
        {sent > 0 && `Simulated sends: ${sent}`}
      </output>
    </div>
  );
}
