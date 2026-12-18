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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@erbium/ui/components/tooltip";

const photo =
  "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=112&h=112&q=80";

const states = [
  { state: "uploading", status: "Uploading · 64%" },
  { state: "processing", status: "Processing" },
  { state: "error", status: "Upload failed" },
  { state: "done", status: "1.8 MB" },
] as const;

/* Each state as a card and as an image tile. The tile's tooltip names it and, until it is done,
   gives its status; a failed tile leaves the tooltip to Retry, which says what a click does. */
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
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <AttachmentAction aria-label="Retry quarterly-report.pdf" />
                    }
                  >
                    <Icon name="refresh-cw" />
                  </TooltipTrigger>
                  <TooltipContent side="bottom">Retry upload</TooltipContent>
                </Tooltip>
              </AttachmentActions>
            )}
            <AttachmentRemove aria-label="Remove quarterly-report.pdf" />
          </Attachment>
          <Attachment
            state={state}
            tooltip={
              state === "error" ? undefined : (
                <>
                  <span>workspace.png</span>
                  {state !== "done" && (
                    <span className="text-background/70">{status}</span>
                  )}
                </>
              )
            }
          >
            <AttachmentMedia variant="image">
              <img alt="" src={photo} width={112} height={112} />
            </AttachmentMedia>
            <span className="sr-only">workspace.png, {status}</span>
            {state === "error" && (
              <AttachmentActions>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <AttachmentAction
                        variant="outline"
                        aria-label="Retry workspace.png"
                      />
                    }
                  >
                    <Icon name="refresh-cw" />
                  </TooltipTrigger>
                  <TooltipContent
                    side="bottom"
                    className="flex-col items-start gap-0"
                  >
                    <span>workspace.png</span>
                    <span className="text-background/70">Retry upload</span>
                  </TooltipContent>
                </Tooltip>
              </AttachmentActions>
            )}
            <AttachmentRemove aria-label="Remove workspace.png" />
          </Attachment>
        </div>
      ))}
    </div>
  );
}
