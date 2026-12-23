import {
  editorReferenceKey,
  readEditorAttachments,
} from "@erbium-ui/react/editor/reference";
import type { EditorReference } from "@erbium-ui/react/editor/reference";
import {
  ReferenceAttachment,
  ReferencePreview,
} from "@erbium/ui/blocks/reference-preview";
import type { ReferencePreviewResolver } from "@erbium/ui/blocks/reference-preview";
import { AttachmentGroup } from "@erbium/ui/components/attachment";
import { Bubble, BubbleContent } from "@erbium/ui/components/bubble";
import { Message, MessageContent } from "@erbium/ui/components/message";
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

const brief: EditorReference = {
  scope: "chat-1",
  id: "message-2/file-1",
  kind: "file",
  label: "brief.md",
};

const photos = new Map([
  [editorReferenceKey(pose), "photo-1524504388940-b1c1722653e1"],
  [editorReferenceKey(lighting), "photo-1500530855697-b586d89ba3ee"],
]);

const resolve: ReferencePreviewResolver = (reference) => {
  const id = photos.get(editorReferenceKey(reference));

  // A text file without a viewer: its quick look shows how it starts, and it opens nothing.
  if (editorReferenceKey(reference) === editorReferenceKey(brief)) {
    return {
      status: "ready",
      source: "Markdown · 2 KB",
      text: "# Brief\n\nKeep the light low and warm, from the left. The pose stays relaxed, with the face turned away from the camera.",
    };
  }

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
        { type: "text", text: " for pose, as " },
        { type: "reference", attrs: brief },
        { type: "text", text: " asks." },
      ],
    },
  ],
};

// Every reference in the message is one of its attachments, shown above the text.
const attachments = readEditorAttachments(sent);

/*
 * The attachments sit above the bubble and the mentions run in its text. Both open the same
 * lightbox, which pages through every image in the message.
 */
export default function ReferencePreviewMessageExample() {
  return (
    <ReferencePreview resolve={resolve}>
      <Message align="end" className="w-full max-w-md">
        <MessageContent>
          <AttachmentGroup aria-label="Message attachments">
            {attachments.map((reference) => (
              <ReferenceAttachment
                key={editorReferenceKey(reference)}
                reference={reference}
                size="sm"
              />
            ))}
          </AttachmentGroup>
          <Bubble>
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
        </MessageContent>
      </Message>
    </ReferencePreview>
  );
}
