import {
  ReferenceMention,
  ReferencePreview,
} from "@erbium/ui/blocks/reference-preview";
import type {
  ReferencePreviewItem,
  ReferencePreviewResolution,
} from "@erbium/ui/blocks/reference-preview";

const image = (id: string, label: string): ReferencePreviewItem => ({
  scope: "chat-1",
  kind: "image",
  id,
  label,
});

const ready = image("ready", "Image 1");
const uploading = image("uploading", "Image 2");
const removed = image("removed", "Image 3");
const revoked = image("revoked", "Image 4");
const failed = image("failed", "Image 5");

// What the host reports for each. Unknown references resolve as unavailable.
const states = new Map<string, ReferencePreviewResolution>([
  [
    "ready",
    {
      status: "ready",
      source: "Attached",
      image: {
        src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=480&h=360&q=75",
        alt: "A portrait in soft window light",
      },
      full: {
        src: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1600&h=1200&q=80",
        width: 1600,
        height: 1200,
      },
    },
  ],
  ["uploading", { status: "loading", source: "Attached", progress: 0.4 }],
  ["revoked", { status: "denied", source: "Shared by Sam" }],
  ["failed", { status: "failed", source: "Attached" }],
]);

export default function ReferencePreviewStatesExample() {
  return (
    <div className="flex max-w-md flex-col gap-group text-body">
      <ReferencePreview resolve={(reference) => states.get(reference.id)}>
        <p>
          Ready <ReferenceMention reference={ready} />, uploading{" "}
          <ReferenceMention reference={uploading} />, removed{" "}
          <ReferenceMention reference={removed} />, no access{" "}
          <ReferenceMention reference={revoked} /> and failed{" "}
          <ReferenceMention reference={failed} />.
        </p>
      </ReferencePreview>
      {/* Without a ReferencePreview, a mention is plain text with its stored label. */}
      <p>
        Fallback <ReferenceMention reference={ready} /> without a preview.
      </p>
    </div>
  );
}
