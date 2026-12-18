import {
  Dropzone as DropzonePrimitive,
  formatFileSize,
} from "@erbium-ui/react/dropzone";
import type {
  DropzoneRootProps,
  DropzoneTriggerProps,
} from "@erbium-ui/react/dropzone";
import { useUpload } from "@erbium-ui/react/upload";
import type { Upload, UploadStore } from "@erbium-ui/react/upload";
import type * as React from "react";

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
} from "#components/attachment";
import { Icon } from "#components/icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/tooltip";
import { cn } from "#lib/utils";

/* The root owns no surface. It positions an overlay and exposes the drag to its parts as
   `group/dropzone`: `data-dragging` while files would land here, `data-drag-over` while the
   pointer is over it. */
const Dropzone = ({ className, ...props }: DropzoneRootProps) => (
  <DropzonePrimitive.Root
    data-slot="dropzone"
    className={cn("group/dropzone relative", className)}
    {...props}
  />
);

/* The dashed area with its text centered. It is also the picker button, so a click, Enter or
   Space chooses files and a screen reader hears its text as the button's name. */
const DropzoneArea = ({ className, ...props }: DropzoneTriggerProps) => (
  <DropzonePrimitive.Trigger
    data-slot="dropzone-area"
    className={cn(
      "flex w-full min-w-0 flex-col items-center justify-center gap-tight rounded-xl border border-dashed border-border p-8 text-center text-balance transition-colors duration-150 outline-none group-data-dragging/dropzone:border-ring group-data-dragging/dropzone:bg-accent hover:bg-accent focus-visible:border-ring focus-visible:ring-(length:--control-ring-width) focus-visible:ring-focus-halo-strong motion-reduce:transition-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-disabled:hover:bg-transparent",
      className
    )}
    {...props}
  />
);

const DropzoneTitle = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    data-slot="dropzone-title"
    className={cn("text-caption font-medium text-foreground", className)}
    {...props}
  />
);

const DropzoneDescription = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    data-slot="dropzone-description"
    className={cn("text-metadata text-muted-foreground", className)}
    {...props}
  />
);

/* Covers the element it is placed in while files dragged anywhere on the page would land in
   the dropzone, such as a composer with `target="page"`. Place it inside the composer's
   surface. It paints the field face over the content with the same radius as a composer;
   pass another `rounded-*` for a different surface. */
const DropzoneOverlay = ({
  className,
  children = "Drop files to attach",
  ...props
}: React.ComponentProps<"div">) => (
  <div
    data-slot="dropzone-overlay"
    aria-hidden="true"
    className={cn(
      "pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl border border-dashed border-ring bg-surface-input p-4 text-center text-caption font-medium text-foreground opacity-0 transition-opacity duration-150 group-data-dragging/dropzone:opacity-100 motion-reduce:transition-none",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

type UploadAttachmentState = NonNullable<
  React.ComponentProps<typeof Attachment>["state"]
>;

const STATE: Record<Upload["status"], UploadAttachmentState> = {
  canceled: "error",
  done: "done",
  error: "error",
  processing: "processing",
  queued: "uploading",
  uploading: "uploading",
};

const LABEL: Record<Upload["status"], string> = {
  canceled: "Upload failed",
  done: "",
  error: "Upload failed",
  processing: "Processing",
  queued: "Waiting",
  uploading: "Uploading",
};

// What the status line says. A done file shows its size.
const describe = ({ file, loaded, status, total }: Upload) => {
  if (status === "done") {
    return formatFileSize(file.size);
  }

  if (status === "uploading") {
    const percent = Math.round((total > 0 ? loaded / total : 0) * 100);

    return `${LABEL.uploading} · ${String(percent)}%`;
  }

  return LABEL[status];
};

type UploadAttachmentProps = Omit<
  React.ComponentProps<typeof Attachment>,
  "state" | "children" | "tooltip"
> & {
  store: UploadStore;
  id: string;
  /**
   * How an image shows: a `card` with its name and status, like any file, or a `tile` of the
   * image alone. Pick one per surface; the shape never changes with the upload's state.
   * @default "card"
   */
  imageLayout?: "card" | "tile";
  /**
   * The element that opens a finished upload, such as a `LightboxTrigger`. It is rendered as an
   * `AttachmentTrigger` around the media, so the whole attachment is its hit area.
   */
  trigger?: React.ReactElement;
  disabled?: boolean;
  /** Called by the remove badge. Defaults to removing the upload from the store. */
  onRemove?: () => void;
};

/* One upload as an attachment. It follows that upload alone, so progress re-renders this
   attachment and nothing else. A beam laps the rim while it uploads, and an image dims until it
   is done. Only a finished upload opens; a failed one offers Retry in its place. */
const UploadAttachment = ({
  store,
  id,
  imageLayout = "card",
  trigger,
  disabled,
  onRemove,
  ...props
}: UploadAttachmentProps) => {
  const upload = useUpload(store, id);

  if (!upload) {
    return null;
  }

  const { file, status } = upload;
  const preview = file.type.startsWith("image/") ? store.previewUrl(id) : null;
  const failed = status === "error" || status === "canceled";
  const tile = imageLayout === "tile" && preview !== null;
  const summary = describe(upload);
  let tooltip: React.ReactNode;

  /* A tile shows only the image, so its tooltip names it and, until it is done, says how the
     upload is going. A failed tile leaves the tooltip to its Retry button, which says what a
     click does. */
  if (tile && !failed) {
    tooltip = (
      <>
        <span>{file.name}</span>
        {status !== "done" && (
          <span className="text-background/70">{summary}</span>
        )}
      </>
    );
  }

  let media = (
    <AttachmentMedia variant={preview === null ? "icon" : "image"}>
      {preview === null ? (
        <Icon name={failed ? "alert-square" : "file-01"} />
      ) : (
        <img alt="" src={preview} />
      )}
    </AttachmentMedia>
  );

  if (status === "done" && trigger) {
    media = (
      <AttachmentTrigger aria-label={`Open ${file.name}`} render={trigger}>
        {media}
      </AttachmentTrigger>
    );
  }

  return (
    <Attachment {...props} state={STATE[status]} tooltip={tooltip}>
      {media}
      {tile ? (
        <span className="sr-only">
          {file.name}, {summary}
        </span>
      ) : (
        <AttachmentContent>
          <AttachmentTitle>{file.name}</AttachmentTitle>
          <AttachmentDescription>{summary}</AttachmentDescription>
        </AttachmentContent>
      )}
      {failed && (
        <AttachmentActions>
          <Tooltip>
            <TooltipTrigger
              render={
                <AttachmentAction
                  variant={tile ? "outline" : "ghost"}
                  disabled={disabled}
                  aria-label={`Retry ${file.name}`}
                  onClick={() => {
                    store.retry(id);
                  }}
                />
              }
            >
              <Icon name="refresh-cw" />
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              className="flex-col items-start gap-0"
            >
              {tile && <span>{file.name}</span>}
              <span className={cn(tile && "text-background/70")}>
                Retry upload
              </span>
            </TooltipContent>
          </Tooltip>
        </AttachmentActions>
      )}
      <AttachmentRemove
        disabled={disabled}
        aria-label={`Remove ${file.name}`}
        onClick={
          onRemove ??
          (() => {
            store.remove(id);
          })
        }
      />
    </Attachment>
  );
};

export {
  Dropzone,
  DropzoneArea,
  DropzoneDescription,
  DropzoneOverlay,
  DropzoneTitle,
  UploadAttachment,
};

export type { UploadAttachmentProps };
