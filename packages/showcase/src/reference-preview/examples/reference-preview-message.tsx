import { editorReferenceKey } from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import { ReferencePreview } from "@erbium/ui/blocks/reference-preview";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import {
  createComposerExtensions,
  Editor,
  EditorContent,
} from "@erbium/ui/editor/editor";
import { createEditorReferenceExtensions } from "@erbium/ui/editor/editor-reference";

const pose: EditorReference = {
  scope: "chat-1",
  id: "message-2/image-1",
  kind: "image",
  label: "Image 1",
};

const lighting: EditorReference = {
  scope: "chat-1",
  id: "message-2/image-2",
  kind: "image",
  label: "Image 2",
};

const photos = new Map([
  [editorReferenceKey(pose), "photo-1524504388940-b1c1722653e1"],
  [editorReferenceKey(lighting), "photo-1500530855697-b586d89ba3ee"],
]);

const resolve: ReferencePreviewResolver = (reference) => {
  const id = photos.get(editorReferenceKey(reference));

  return id === undefined
    ? undefined
    : {
        status: "ready",
        source: "Sent with this message",
        thumbnail: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=48&h=48`,
        image: {
          src: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=480&h=360&q=75`,
          alt: reference.label,
        },
        full: {
          src: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1600&h=1200&q=80`,
          width: 1600,
          height: 1200,
        },
      };
};

const extensions = createComposerExtensions({
  extensions: createEditorReferenceExtensions(),
});

// The same document JSON the composer captured, shown read-only. Tab reaches each mention.
const sent = {
  type: "doc",
  attrs: { attachments: [pose, lighting] },
  content: [
    {
      type: "paragraph",
      content: [
        { type: "text", text: "Use " },
        { type: "reference", attrs: lighting },
        { type: "text", text: " for " },
        { type: "text", text: "lighting", marks: [{ type: "bold" }] },
        { type: "text", text: " and " },
        { type: "reference", attrs: pose },
        { type: "text", text: " for pose." },
      ],
    },
  ],
};

export default function ReferencePreviewMessageExample() {
  return (
    <ReferencePreview resolve={resolve}>
      <Bubble align="end">
        <BubbleContent>
          <Editor
            label="Sent message"
            readOnly
            defaultValue={sent}
            extensions={extensions}
          >
            <EditorContent />
          </Editor>
        </BubbleContent>
      </Bubble>
    </ReferencePreview>
  );
}
