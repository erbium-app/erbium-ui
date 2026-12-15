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
} from "#components/attachment";
import { Icon } from "#components/icon";
import { Spinner } from "#components/spinner";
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
  canceled: "Canceled",
  done: "",
  error: "Upload failed",
  processing: "Processing",
  queued: "Waiting",
  uploading: "Uploading",
};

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
  "state" | "children"
> & {
  imageLayout?: "thumbnail" | "card";
  disabled?: boolean;
  /** Interactive media for a completed thumbnail. */
  renderImage?: (src: string) => React.ReactElement;
  store: UploadStore;
  id: string;
  /** Called by the remove badge. Defaults to removing the upload from the store. */
  onRemove?: () => void;
};

/* One upload as an attachment card. It follows that upload alone, so progress re-renders this
   card and nothing else. Images show their local preview, dimmed until the upload is done. */
const UploadAttachment = ({
  renderImage,
  imageLayout = "card",
  disabled,
  store,
  id,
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

  const compact = imageLayout === "thumbnail" && preview !== null && !failed;

  const media = (
    <AttachmentMedia variant={preview === null ? "icon" : "image"}>
      {preview === null ? (
        <UploadIcon upload={upload} />
      ) : (
        <img alt="" src={preview} />
      )}
    </AttachmentMedia>
  );

  return (
    <Attachment
      state={STATE[status]}
      {...props}
      orientation={compact ? "vertical" : props.orientation}
      size={compact ? "xs" : props.size}
      className={cn(props.className, compact && "w-14")}
    >
      {compact && status === "done" && renderImage
        ? renderImage(preview)
        : media}
      {compact ? (
        status !== "done" && (
          <span className="sr-only">
            {file.name} {describe(upload)}
          </span>
        )
      ) : (
        <AttachmentContent>
          <AttachmentTitle>{file.name}</AttachmentTitle>
          <AttachmentDescription>{describe(upload)}</AttachmentDescription>
        </AttachmentContent>
      )}
      {failed && (
        <AttachmentActions>
          <AttachmentAction
            disabled={disabled}
            aria-label={`Retry ${file.name}`}
            onClick={() => {
              store.retry(id);
            }}
          >
            <Icon name="refresh-cw" />
          </AttachmentAction>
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

const UploadIcon = ({ upload }: { upload: Upload }) => {
  if (upload.status === "error" || upload.status === "canceled") {
    return <Icon name="alert-square" />;
  }

  if (upload.status === "done") {
    return <Icon name="file-01" />;
  }

  return <Spinner />;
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
