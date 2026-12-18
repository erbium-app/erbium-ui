import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
} from "@erbium/ui/components/attachment";
import { Icon } from "@erbium/ui/components/icon";

const photo =
  "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=112&h=112&q=80";

const states = [
  { state: "uploading", status: "Uploading · 64%" },
  { state: "processing", status: "Processing" },
  { state: "error", status: "Upload failed" },
  { state: "done", status: "1.8 MB" },
] as const;

// Each state as a card and as an image tile. The tile says the same through its tooltip.
export default function AttachmentStatesExample() {
  return (
    <div className="mx-auto grid w-full max-w-sm grid-cols-[1fr_auto] items-center gap-related py-12">
      {states.map(({ state, status }) => (
        <div key={state} className="contents">
          <Attachment state={state} className="w-full">
            <AttachmentMedia>
              <Icon name={state === "error" ? "alert-square" : "file-01"} />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>quarterly-report.pdf</AttachmentTitle>
              <AttachmentDescription>{status}</AttachmentDescription>
            </AttachmentContent>
            {state === "error" && (
              <AttachmentActions>
                <AttachmentAction aria-label="Retry quarterly-report.pdf">
                  <Icon name="refresh-cw" />
                </AttachmentAction>
              </AttachmentActions>
            )}
            <AttachmentRemove aria-label="Remove quarterly-report.pdf" />
          </Attachment>
          <Attachment
            state={state}
            tooltip={state === "done" ? "workspace.png" : status}
          >
            <AttachmentMedia variant="image">
              <img alt="" src={photo} width={112} height={112} />
            </AttachmentMedia>
            <span className="sr-only">workspace.png, {status}</span>
            {state === "error" && (
              <AttachmentActions>
                <AttachmentAction
                  variant="outline"
                  className="rounded-full"
                  aria-label="Retry workspace.png"
                >
                  <Icon name="refresh-cw" />
                </AttachmentAction>
              </AttachmentActions>
            )}
            <AttachmentRemove aria-label="Remove workspace.png" />
          </Attachment>
        </div>
      ))}
    </div>
  );
}
