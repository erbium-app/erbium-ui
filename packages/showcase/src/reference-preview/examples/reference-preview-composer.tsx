import { runEditorCommand } from "@erbium-ui/react/editor";
import {
  attachEditorReference,
  detachEditorReference,
  editorReferenceItem,
  editorReferenceKey,
  readEditorAttachments,
} from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  ReferencePreview,
  ReferencePreviewTrigger,
} from "@erbium/ui/blocks/reference-preview";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import {
  Attachment,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTrigger,
} from "@erbium/ui/components/attachment";
import { Button } from "@erbium/ui/components/button";
import { Icon } from "@erbium/ui/components/icon";
import {
  createComposerExtensions,
  Editor,
  EditorContent,
  useEditorInstance,
} from "@erbium/ui/editor/editor";
import { createEditorReferenceExtensions } from "@erbium/ui/editor/editor-reference";
import { EditorSuggestionMenu } from "@erbium/ui/editor/editor-suggestion-menu";
import { useEffect, useState } from "react";

// The host owns media. The draft stores only scoped identities.
const draft = "draft-1";
const chat = "chat-1";

const photo = (id: string, size: number) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${String(size)}&h=${String(Math.round(size * 0.75))}&q=75`;

interface Media {
  photo: string;
  alt: string;
  source: string;
}

const media = new Map<string, Media>([
  [
    editorReferenceKey({ scope: draft, id: "upload-1" }),
    {
      photo: "photo-1524504388940-b1c1722653e1",
      alt: "A portrait in soft window light",
      source: "Attached",
    },
  ],
  [
    editorReferenceKey({ scope: draft, id: "upload-2" }),
    {
      photo: "photo-1500530855697-b586d89ba3ee",
      alt: "Warm evening light over hills",
      source: "Attached",
    },
  ],
  [
    editorReferenceKey({ scope: chat, id: "message-4/image-1" }),
    {
      photo: "photo-1506744038136-46273834b3fb",
      alt: "A lake at dawn",
      source: "Earlier in chat",
    },
  ],
  [
    editorReferenceKey({ scope: draft, id: "upload-3" }),
    {
      photo: "photo-1469474968028-56623f02e42e",
      alt: "Sunlight through a forest",
      source: "Attached",
    },
  ],
]);

const image = (scope: string, id: string, label: string): EditorReference => ({
  kind: "image",
  scope,
  id,
  label,
});

const pose = image(draft, "upload-1", "Image 1");
const lighting = image(draft, "upload-2", "Image 2");
const lake = image(chat, "message-4/image-1", "Image 1");
const forest = image(draft, "upload-3", "Image 3");

// Earlier chat images the user may still mention. Not an asset library.
const context = [lake];

const mention = (reference: EditorReference) => ({
  type: "reference",
  attrs: reference,
});

const text = (value: string) => ({ type: "text", text: value });

const initialDraft = {
  type: "doc",
  attrs: { attachments: [pose, lighting] },
  content: [
    {
      type: "paragraph",
      content: [
        text("Use "),
        mention(lighting),
        text(" for lighting and "),
        mention(pose),
        text(" for pose. Keep "),
        mention(pose),
        mention(lighting),
        text(" together, framed like "),
        mention(lake),
        text("."),
      ],
    },
  ],
};

const AttachmentStrip = ({
  attachments,
  onAttach,
}: {
  attachments: EditorReference[];
  onAttach: () => void;
}) => {
  const editor = useEditorInstance();

  return (
    <div className="flex items-center gap-related px-2 pt-2">
      <AttachmentGroup aria-label="Attached images">
        {attachments.map((reference) => {
          const item = media.get(editorReferenceKey(reference));

          return (
            <Attachment
              key={editorReferenceKey(reference)}
              orientation="vertical"
              size="xs"
              className="w-14"
            >
              <ReferencePreviewTrigger
                aria-label={`${reference.label}, attached`}
                reference={reference}
                render={<AttachmentTrigger />}
              >
                <AttachmentMedia variant="image">
                  {item ? (
                    <img alt="" src={photo(item.photo, 112)} />
                  ) : (
                    <Icon name="image-01" />
                  )}
                </AttachmentMedia>
              </ReferencePreviewTrigger>
              {/* One Undo restores the image and every mention of it. */}
              <AttachmentRemove
                aria-label={`Remove ${reference.label}`}
                onClick={() => {
                  runEditorCommand(editor, detachEditorReference(reference));
                }}
              />
            </Attachment>
          );
        })}
      </AttachmentGroup>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="Attach an image"
        disabled={attachments.some((reference) => reference.id === forest.id)}
        onClick={() => {
          runEditorCommand(editor, attachEditorReference(forest));
          onAttach();
        }}
      >
        <Icon name="image-plus" />
      </Button>
    </div>
  );
};

// The host owns the upload independently of the editor and its Undo history.
const simulateUpload = (report: (progress: number) => void) => {
  let tick = 0;

  const timer = setInterval(() => {
    tick += 1;
    report(Math.min(1, tick / 5));
  }, 400);

  return () => {
    clearInterval(timer);
  };
};

export default function ReferencePreviewComposerExample() {
  const [attachments, setAttachments] = useState(() =>
    readEditorAttachments(initialDraft)
  );

  // Upload progress lives with the host, never in the document.
  const [progress, setProgress] = useState<number | null>(null);
  const [saved, setSaved] = useState<string[]>([]);

  const uploading = progress !== null && progress < 1;

  useEffect(
    () => (uploading ? simulateUpload(setProgress) : undefined),
    [uploading]
  );

  const resolve: ReferencePreviewResolver = (reference) => {
    const item = media.get(editorReferenceKey(reference));

    if (item && reference.id === forest.id && uploading) {
      return { status: "loading", source: item.source, progress };
    }

    return (
      item && {
        status: "ready",
        source: item.source,
        image: { src: photo(item.photo, 480), alt: item.alt },
      }
    );
  };

  const items = [...attachments, ...context].map((reference) =>
    editorReferenceItem(reference, {
      label: reference.label,
      keywords: [media.get(editorReferenceKey(reference))?.source ?? ""],
    })
  );

  return (
    <ReferencePreview
      resolve={resolve}
      renderActions={(reference) => {
        const key = editorReferenceKey(reference);

        return (
          <Button
            size="xs"
            variant="secondary"
            disabled={saved.includes(key)}
            onClick={() => {
              setSaved((keys) => [...keys, key]);
            }}
          >
            {saved.includes(key) ? "Saved" : "Save as Element"}
          </Button>
        );
      }}
    >
      <Editor
        label="Prompt"
        className="w-full max-w-lg rounded-xl border border-border"
        extensions={createComposerExtensions({
          extensions: createEditorReferenceExtensions(),
        })}
        defaultValue={initialDraft}
        onDocumentChange={(doc) => {
          setAttachments(readEditorAttachments(doc));
        }}
      >
        <AttachmentStrip
          attachments={attachments}
          onAttach={() => {
            setProgress(0);
          }}
        />
        <EditorContent className="[&_.tiptap]:min-h-20 [&_.tiptap]:p-3" />
        <EditorSuggestionMenu
          label="Images"
          scopeKey={draft}
          sources={{ "@": { allowSpaces: true, items } }}
        >
          {(item) => (
            <span className="flex w-full items-center justify-between gap-related">
              <span>{item.label}</span>
              <span className="text-metadata text-muted-foreground">
                {item.keywords?.[0]}
              </span>
            </span>
          )}
        </EditorSuggestionMenu>
      </Editor>
    </ReferencePreview>
  );
}
