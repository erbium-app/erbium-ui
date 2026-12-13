import {
  useAttachmentManager,
  useAttachments,
} from "@erbium-ui/react/attachment-manager";
import type { AttachmentManager } from "@erbium-ui/react/attachment-manager";
import { Dropzone as Primitive } from "@erbium-ui/react/dropzone";
import { runEditorCommand } from "@erbium-ui/react/editor";
import {
  detachEditorReference,
  editorReferenceItem,
  editorReferenceKey,
} from "@erbium-ui/react/editor/reference";
import type { Upload } from "@erbium-ui/react/upload";
import {
  Dropzone,
  DropzoneOverlay,
  UploadAttachment,
} from "@erbium/ui/blocks/dropzone";
import { ReferencePreview } from "@erbium/ui/blocks/reference-preview";
import type {
  ReferencePreviewResolution,
  ReferencePreviewResolver,
} from "@erbium/ui/blocks/reference-preview";
import { AttachmentGroup } from "@erbium/ui/components/attachment";
import { Button } from "@erbium/ui/components/button";
import {
  createComposerExtensions,
  Editor,
  EditorContent,
  useEditorInstance,
} from "@erbium/ui/editor/editor";
import { useEditorDropzone } from "@erbium/ui/editor/editor-dropzone";
import { createEditorReferenceExtensions } from "@erbium/ui/editor/editor-reference";
import { EditorSuggestionMenu } from "@erbium/ui/editor/editor-suggestion-menu";
import type * as React from "react";
import { useMemo, useSyncExternalStore } from "react";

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

const ComposerDropzone = ({
  attach,
  children,
}: {
  attach: ReturnType<typeof useEditorDropzone>["attach"];
  children: React.ReactNode;
}) => {
  const editor = useEditorInstance();

  return (
    <Dropzone
      target="page"
      {...rules}
      onFiles={(files, details) => {
        attach(editor, files, details);
      }}
    >
      {children}
      <Primitive.Trigger
        render={
          <Button type="button" className="m-2" size="sm" variant="ghost" />
        }
      >
        Attach images
      </Primitive.Trigger>
      <DropzoneOverlay>Drop images to attach</DropzoneOverlay>
    </Dropzone>
  );
};

const AttachmentStrip = ({ manager }: { manager: AttachmentManager }) => {
  const editor = useEditorInstance();
  const attachments = useAttachments(manager);

  if (attachments.length === 0) {
    return null;
  }

  return (
    <div className="px-3 pt-2">
      <AttachmentGroup aria-label="Attached images">
        {attachments.map((reference) => (
          <UploadAttachment
            key={editorReferenceKey(reference)}
            store={manager.uploads}
            id={reference.id}
            size="sm"
            className="max-w-48"
            // One Undo restores the image and every mention of it.
            onRemove={() => {
              runEditorCommand(editor, detachEditorReference(reference));
            }}
          />
        ))}
      </AttachmentGroup>
    </div>
  );
};

const MentionMenu = ({ manager }: { manager: AttachmentManager }) => {
  const attachments = useAttachments(manager);

  return (
    <EditorSuggestionMenu
      label="Images"
      scopeKey={JSON.stringify(attachments.map(editorReferenceKey))}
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

  const { attach, clipboard, rejected, onDocumentChange } = useEditorDropzone(
    manager,
    rules
  );

  const extensions = useMemo(
    () =>
      createComposerExtensions({
        clipboard,
        extensions: createEditorReferenceExtensions(),
      }),
    [clipboard]
  );

  return (
    <div className="flex w-full max-w-lg flex-col gap-related">
      <ReferencePreview resolve={resolve}>
        <Editor
          label="Prompt"
          className="w-full rounded-xl surface-field"
          extensions={extensions}
          onDocumentChange={onDocumentChange}
        >
          <ComposerDropzone attach={attach}>
            <AttachmentStrip manager={manager} />
            <EditorContent className="[&_.tiptap]:min-h-20 [&_.tiptap]:p-3" />
            <MentionMenu manager={manager} />
          </ComposerDropzone>
        </Editor>
      </ReferencePreview>
      {/* Mounted while empty, so screen readers announce what was left out. */}
      <output className="block text-metadata text-error empty:hidden">
        {rejected.length > 0 && `Not added: ${rejected.join(", ")}`}
      </output>
    </div>
  );
}
