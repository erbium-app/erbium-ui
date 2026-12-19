import {
  editorReferenceItem,
  editorReferenceKey,
} from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { ReferencePreview } from "@erbium/ui/blocks/reference-preview";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import {
  createComposerExtensions,
  Editor,
  EditorContent,
} from "@erbium/ui/editor/editor";
import { createEditorReferenceExtensions } from "@erbium/ui/editor/editor-reference";
import { EditorSuggestionMenu } from "@erbium/ui/editor/editor-suggestion-menu";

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

// The draft's own uploads, and an earlier chat image the user may still mention.
const items = [pose, lighting, lake].map((reference) =>
  editorReferenceItem(reference, {
    label: reference.label,
    keywords: [media.get(editorReferenceKey(reference))?.source ?? ""],
  })
);

const mention = (reference: EditorReference) => ({
  type: "reference",
  attrs: reference,
});

const text = (value: string) => ({ type: "text", text: value });

const initialDraft = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [
        text("Use "),
        mention(lighting),
        text(" for lighting and "),
        mention(pose),
        text(" for the pose. Match the framing of "),
        mention(lake),
        text("."),
      ],
    },
  ],
};

const resolve: ReferencePreviewResolver = (reference) => {
  const item = media.get(editorReferenceKey(reference));

  return (
    item && {
      status: "ready",
      source: item.source,
      thumbnail: photo(item.photo, 48),
      image: { src: photo(item.photo, 480), alt: item.alt },
      // Loaded only when the lightbox opens.
      full: { src: photo(item.photo, 1600), width: 1600, height: 1200 },
    }
  );
};

const extensions = createComposerExtensions({
  extensions: createEditorReferenceExtensions(),
});

export default function ReferencePreviewComposerExample() {
  return (
    <ReferencePreview resolve={resolve}>
      <Editor
        label="Prompt"
        className="w-full max-w-lg rounded-xl surface-field"
        extensions={extensions}
        defaultValue={initialDraft}
      >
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
