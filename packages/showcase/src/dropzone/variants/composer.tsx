import {
  useAttachmentManager,
  useAttachments,
} from "@erbium-ui/react/attachment-manager";
import type { AttachmentManager } from "@erbium-ui/react/attachment-manager";
import {
  editorReferenceItem,
  editorReferenceKey,
} from "@erbium-ui/react/editor/reference";
import type { Upload } from "@erbium-ui/react/upload";
import { Composer } from "@erbium/ui/blocks/composer";
import { ReferencePreview } from "@erbium/ui/blocks/reference-preview";
import type {
  ReferencePreviewResolution,
  ReferencePreviewResolver,
} from "@erbium/ui/blocks/reference-preview";
import { useMemo, useSyncExternalStore, useState } from "react";

import { simulateUpload } from "#uploading";

const rules = { accept: "image/*", maxSize: 20_000_000 };

/* What a reference preview shows for an upload. The local object URL appears once the upload
   is done; until then the preview shows a loading state. */
const previewOf = (
  upload: Upload,
  url: string | null
): ReferencePreviewResolution => {
  if (upload.status === "error" || upload.status === "canceled") {
    return { status: "failed" };
  }

  if (upload.status !== "done") {
    return { status: "loading" };
  }

  return {
    image: url === null ? undefined : { alt: "", src: url },
    source: "Attached",
    status: "ready",
    thumbnail: url ?? undefined,
  };
};

// Progress stays on each card. Refresh mentions only when a file changes status.
const useUploadPreviews = (manager: AttachmentManager) => {
  const snapshot = () =>
    JSON.stringify(
      manager.attachments().map((ref) => [ref.id, manager.status(ref)])
    );

  const revision = useSyncExternalStore(manager.subscribe, snapshot, snapshot);

  return useMemo(() => {
    const resolve: ReferencePreviewResolver = (reference) => {
      const upload =
        reference.scope === manager.scope
          ? manager.uploads.get(reference.id)
          : undefined;

      return (
        upload && previewOf(upload, manager.uploads.previewUrl(reference.id))
      );
    };

    return { resolve, revision };
  }, [manager, revision]).resolve;
};

const MentionMenu = ({ manager }: { manager: AttachmentManager }) => {
  const attachments = useAttachments(manager);

  return (
    <Composer.Suggestions
      label="Images"
      key={JSON.stringify(attachments.map(editorReferenceKey))}
      sources={{
        "@": {
          allowSpaces: true,
          items: attachments.map((reference) =>
            editorReferenceItem(reference, { label: reference.label })
          ),
        },
      }}
    />
  );
};

export default function DropzoneComposerExample() {
  const manager = useAttachmentManager({
    scope: "draft-1",
    upload: simulateUpload,
  });

  const resolve = useUploadPreviews(manager);

  const [sent, setSent] = useState(0);

  return (
    <div className="flex w-full max-w-lg flex-col gap-related">
      <ReferencePreview resolve={resolve}>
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
            <MentionMenu manager={manager} />
            <Composer.Toolbar>
              <Composer.Attach>Attach images</Composer.Attach>
              <Composer.Submit />
            </Composer.Toolbar>
            <Composer.DropOverlay>Drop images to attach</Composer.DropOverlay>
          </Composer.Frame>
        </Composer.Root>
      </ReferencePreview>
      <output className="text-metadata text-muted-foreground">
        {sent > 0 && `Simulated sends: ${sent}`}
      </output>
    </div>
  );
}
