import { useAttachmentManager } from "@erbium-ui/react/attachment-manager";
import { Composer } from "@erbium/ui/blocks/composer";
import { useState } from "react";

import { simulateUpload } from "#uploading";

const rules = { accept: "image/*", maxSize: 20_000_000 };

export default function DropzoneComposerExample() {
  const manager = useAttachmentManager({
    scope: "draft-1",
    upload: simulateUpload,
  });

  const [sent, setSent] = useState(0);

  return (
    <div className="flex w-full max-w-lg flex-col gap-related">
      <Composer.Root
        scopeKey={manager.scope}
        label="Prompt"
        attachments={manager}
        target="page"
        rules={rules}
        allowAttachmentsOnly
        onSubmit={({ operationId }) => {
          setSent((count) => count + 1);

          return { kind: "accepted", operationId };
        }}
      >
        <Composer.Frame>
          <Composer.Status />
          <Composer.Attachments manager={manager} />
          <Composer.Input placeholder="Drop an image, then type @ to mention it" />
          <Composer.Suggestions label="Images" />
          <Composer.Toolbar>
            <Composer.Attach>Attach images</Composer.Attach>
            <Composer.Submit />
          </Composer.Toolbar>
          <Composer.DropOverlay>Drop images to attach</Composer.DropOverlay>
        </Composer.Frame>
      </Composer.Root>

      <output className="text-metadata text-muted-foreground">
        {sent > 0 && `Simulated sends: ${sent}`}
      </output>
    </div>
  );
}
