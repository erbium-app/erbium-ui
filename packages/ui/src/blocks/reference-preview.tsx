import { Button as ButtonPrimitive } from "@base-ui/react/button";
import type { useRender } from "@base-ui/react/use-render";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  useReferenceGallery,
  collectGallery,
  matchMediaType,
  referenceKey,
} from "@erbium-ui/react/reference-preview";
import type {
  GalleryEntry,
  ReferenceFile,
  ReferencePreviewItem,
  ReferencePreviewResolution,
  ReferencePreviewResolver,
} from "@erbium-ui/react/reference-preview";
import { createContext, use, useEffect, useMemo, useState } from "react";
import type { ComponentProps, ComponentType, ReactNode } from "react";

import {
  createLightboxHandle,
  Lightbox,
  LightboxGallery,
  LightboxMedia,
  LightboxTrigger,
  LightboxZoom,
  useActiveLightbox,
  useLightboxContext,
  useLightboxPayload,
  useLightboxTriggerContext,
} from "#blocks/lightbox";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
} from "#components/attachment";
import { Button } from "#components/button";
import {
  createHoverCardHandle,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "#components/hover-card";
import { Icon } from "#components/icon";
import {
  InlineReference,
  InlineReferencePreview,
  InlineReferencePreviewLabel,
  InlineReferencePreviewMedia,
  InlineReferencePreviewText,
} from "#components/inline-reference";
import type { InlineReferenceState } from "#components/inline-reference";
import { Spinner } from "#components/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "#components/tooltip";

type IconName = ComponentProps<typeof Icon>["name"];

const unresolved: ReferencePreviewResolution = { status: "unavailable" };

const messages: Record<InlineReferenceState, string | null> = {
  ready: null,
  loading: "Loading preview…",
  unavailable: "No longer available",
  denied: "You don’t have access to this",
  failed: "Couldn’t load the preview",
};

interface ReferenceViewerProps {
  reference: ReferencePreviewItem;
  file: ReferenceFile;
}

/**
 * The host's viewers by media type, such as `application/pdf`, or by family, such as `text/*`.
 * Each fills the lightbox slide it is given.
 */
type ReferenceViewers = Readonly<
  Record<string, ComponentType<ReferenceViewerProps>>
>;

const noViewers: ReferenceViewers = {};

/** Whether a reference opens as an image, the one kind the lightbox shows by itself. */
const isImageReference = (reference: Pick<ReferencePreviewItem, "kind">) =>
  reference.kind === "image";

// The host's viewer for a ready file. Images keep the lightbox's own, with zoom.
const viewerOf = (
  viewers: ReferenceViewers,
  reference: ReferencePreviewItem,
  { status, file }: ReferencePreviewResolution
) =>
  status === "ready" && file && !isImageReference(reference)
    ? matchMediaType(viewers, file.type)
    : undefined;

// The image the lightbox shows. Only a ready resolution shows one.
const viewerImage = (
  resolution: ReferencePreviewResolution
): ReferencePreviewResolution["full"] =>
  resolution.status === "ready"
    ? (resolution.full ?? resolution.image)
    : undefined;

// What stands in for media that is not shown: a lock where access is denied, else its kind.
const placeholderIcon = (
  reference: ReferencePreviewItem,
  status: ReferencePreviewResolution["status"]
): IconName => {
  if (status === "denied") {
    return "lock";
  }

  return reference.kind === "image" ? "image-01" : "file-01";
};

const statusMessage = (resolution: ReferencePreviewResolution) => {
  if (resolution.status === "loading" && resolution.progress !== undefined) {
    return `Uploading ${String(Math.round(resolution.progress * 100))}%`;
  }

  return resolution.status === "failed" && resolution.retry
    ? "Couldn’t upload"
    : messages[resolution.status];
};

/*
 * The picture a chip or tile draws for a ready reference: its thumbnail, else the preview image.
 * Every surface reads it here, so a resolver that gives only `image` still shows a picture.
 */
const thumbnailOf = (resolution: ReferencePreviewResolution) => {
  const src =
    resolution.status === "ready"
      ? (resolution.thumbnail ?? resolution.image?.src)
      : undefined;

  return src === "" ? undefined : src;
};

// A broken thumbnail does not change the underlying resource's availability.
const PreviewImage = ({
  src,
  alt,
}: NonNullable<ReferencePreviewResolution["image"]>) => {
  const [failed, setFailed] = useState(false);

  return failed ? (
    <span className="text-caption">{messages.failed}</span>
  ) : (
    <img
      alt={alt}
      decoding="async"
      loading="lazy"
      src={src}
      onError={() => {
        setFailed(true);
      }}
    />
  );
};

interface ReferencePreviewContextValue {
  hover: ReturnType<typeof createHoverCardHandle<ReferencePreviewItem>>;
  viewer: ReturnType<typeof createLightboxHandle<ReferencePreviewItem>>;
  resolve: (reference: ReferencePreviewItem) => ReferencePreviewResolution;
  viewers: ReferenceViewers;
  /** Adds a mounted trigger to the lightbox gallery. Returns the cleanup. */
  register: (trigger: Element, reference: ReferencePreviewItem) => () => void;
}

const ReferencePreviewContext =
  createContext<ReferencePreviewContextValue | null>(null);

const useReferencePreview = (part: string) => {
  const context = use(ReferencePreviewContext);

  if (context === null) {
    throw new Error(`<${part}> must be inside <ReferencePreview>.`);
  }

  return context;
};

const previewFrame =
  "w-auto max-w-(--available-width) overflow-hidden p-0 **:data-[slot=inline-reference-preview-media]:rounded-none";

/** The start of a text file, else the image or the state that stands in for it, with the name. */
const ReferencePreviewCard = ({
  reference,
  resolution,
}: {
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
}) => {
  const { status, image, text } = resolution;
  const label = resolution.label ?? reference.label;

  if (status === "ready" && !image && text !== undefined) {
    return (
      <InlineReferencePreviewText label={label}>
        {text}
      </InlineReferencePreviewText>
    );
  }

  const message = statusMessage(resolution);
  let media: ReactNode = <Icon name={placeholderIcon(reference, status)} />;

  if (status === "ready" && image) {
    media = (
      <PreviewImage
        key={JSON.stringify([reference.scope, reference.id, image.src])}
        src={image.src}
        alt={image.alt}
      />
    );
  } else if (status === "loading") {
    media = <Spinner />;
  }

  return (
    <InlineReferencePreviewMedia data-state={status}>
      {media}
      {message === null ? null : (
        <span className="absolute inset-x-2 top-2 text-center text-metadata">
          {message}
        </span>
      )}
      <InlineReferencePreviewLabel>{label}</InlineReferencePreviewLabel>
    </InlineReferencePreviewMedia>
  );
};

// Mounts the host's viewer while its slide is in view, so opening one file loads no other.
const FileSlide = ({
  index,
  viewer: Viewer,
  ...props
}: ReferenceViewerProps & {
  index: number;
  viewer: ComponentType<ReferenceViewerProps>;
}) => {
  const { activeIndex } = useLightboxContext();

  return (
    <div
      data-slot="reference-preview-file"
      className="mx-auto size-full max-w-4xl overflow-auto bg-background md:rounded-lg"
    >
      {activeIndex === index && <Viewer {...props} />}
    </div>
  );
};

const referenceSlide = (
  { key: id, reference, resolution }: GalleryEntry,
  index: number,
  viewers: ReferenceViewers
) => {
  const label = resolution.label ?? reference.label;
  const viewer = viewerOf(viewers, reference, resolution);

  if (viewer && resolution.file) {
    return {
      id,
      label,
      content: (
        <FileSlide
          index={index}
          viewer={viewer}
          reference={reference}
          file={resolution.file}
        />
      ),
    };
  }

  const full = viewerImage(resolution);

  const content =
    full === undefined ? (
      <div className="grid h-full place-items-center">
        <InlineReferencePreview className="overflow-hidden rounded-lg bg-popover **:data-[slot=inline-reference-preview-media]:rounded-none">
          <ReferencePreviewCard reference={reference} resolution={resolution} />
        </InlineReferencePreview>
      </div>
    ) : (
      <LightboxZoom>
        <LightboxMedia width={full.width} height={full.height}>
          <PreviewImage
            key={full.src}
            src={full.src}
            alt={resolution.image?.alt ?? label}
          />
        </LightboxMedia>
      </LightboxZoom>
    );

  return { id, label, content };
};

/** Host actions of the slide in view. */
const ReferenceActions = ({
  gallery,
  renderActions,
}: { gallery: GalleryEntry[] } & Pick<
  ReferencePreviewProps,
  "renderActions"
>) => {
  const { activeIndex } = useLightboxContext();
  const active = gallery.at(activeIndex);

  return active?.resolution.status === "ready" && renderActions ? (
    <div className="flex items-center gap-related">
      {renderActions(active.reference, active.resolution)}
    </div>
  ) : null;
};

/** One gallery of everything on the surface that has a viewer, opened at the activated reference. */
const ReferenceViewer = ({
  triggers,
  resolve,
  viewers,
  renderActions,
}: {
  triggers: ReadonlyMap<Element, ReferencePreviewItem>;
} & Pick<ReferencePreviewContextValue, "resolve" | "viewers"> &
  Pick<ReferencePreviewProps, "renderActions">) => {
  const opened = useLightboxPayload<ReferencePreviewItem>();

  if (!opened) {
    return null;
  }

  const gallery = collectGallery(
    triggers,
    opened,
    resolve,
    (reference, resolution) =>
      viewerImage(resolution) !== undefined ||
      viewerOf(viewers, reference, resolution) !== undefined
  );

  return (
    <LightboxGallery
      label={
        gallery.every(({ reference }) => isImageReference(reference))
          ? "Referenced images"
          : "Referenced files"
      }
      items={gallery.map((entry, index) =>
        referenceSlide(entry, index, viewers)
      )}
      data-slot="reference-preview-viewer"
      onKeyDown={(event) => {
        // The lightbox closes itself. A chat's own Escape, such as stopping a run, never sees it.
        if (event.key === "Escape") {
          event.stopPropagation();
        }
      }}
    >
      <ReferenceActions gallery={gallery} renderActions={renderActions} />
    </LightboxGallery>
  );
};

interface ReferencePreviewProps {
  /** Looks up the current state of a reference. Return `undefined` for anything unknown. */
  resolve: ReferencePreviewResolver;
  /**
   * Viewers for files that are not images, by media type, such as `{ "application/pdf": Pdf }`.
   * A file with one opens in the lightbox beside the images; any other opens nothing. Keep the
   * object stable, such as outside the component.
   */
  viewers?: ReferenceViewers;
  /** Host actions in the lightbox, such as saving the image elsewhere. */
  renderActions?: (
    reference: ReferencePreviewItem,
    resolution: ReferencePreviewResolution
  ) => ReactNode;
  children?: ReactNode;
}

/**
 * One hover preview and one lightbox shared by every reference trigger inside, such as the
 * mentions in a prompt or message and the thumbnails of its attachments. Hover or focus shows a
 * quick look; a click, tap or Enter opens an image, or a file with a viewer, in the lightbox.
 */
const ReferencePreview = ({
  resolve: resolveProp,
  viewers = noViewers,
  renderActions,
  children,
}: ReferencePreviewProps) => {
  const hover = useMemo(
    () => createHoverCardHandle<ReferencePreviewItem>(),
    []
  );

  const viewer = useMemo(
    () => createLightboxHandle<ReferencePreviewItem>(),
    []
  );

  const [hoverTrigger, setHoverTrigger] = useState<Element | null>(null);
  const { triggers, register, finalFocus } = useReferenceGallery();
  const active = useActiveLightbox();

  const context = useMemo(
    () => ({
      hover,
      viewer,
      viewers,
      register,
      resolve: (reference: ReferencePreviewItem) =>
        resolveProp(reference) ?? unresolved,
    }),
    [hover, viewer, viewers, resolveProp, register]
  );

  // Capture before the editor handles Escape, but leave unrelated surfaces alone.
  useEffect(() => {
    const owner = hoverTrigger?.ownerDocument;

    const editor = hoverTrigger?.closest(
      "[data-slot=editor], [contenteditable='true']"
    );

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        !hoverTrigger ||
        event.key !== "Escape" ||
        event.isComposing ||
        event.defaultPrevented
      ) {
        return;
      }

      const path = event.composedPath();

      if (
        event.target === owner?.body ||
        path.includes(hoverTrigger) ||
        (editor && path.includes(editor))
      ) {
        event.preventDefault();
        event.stopPropagation();
        hover.close();
      }
    };

    owner?.addEventListener("keydown", onKeyDown, true);

    return () => {
      owner?.removeEventListener("keydown", onKeyDown, true);
    };
  }, [hover, hoverTrigger]);

  return (
    <ReferencePreviewContext value={context}>
      {children}
      <HoverCard
        handle={hover}
        onOpenChange={(open, eventDetails) => {
          // No quick look over a lightbox, this one or another in view.
          if (open && (viewer.isOpen || active !== null)) {
            eventDetails.cancel();

            return;
          }

          setHoverTrigger(open ? (eventDetails.trigger ?? null) : null);
        }}
      >
        {({ payload }) =>
          payload ? (
            <HoverCardContent
              side="top"
              sideOffset={6}
              className={previewFrame}
              data-slot="reference-preview-hover"
            >
              <InlineReferencePreview>
                <ReferencePreviewCard
                  reference={payload}
                  resolution={context.resolve(payload)}
                />
              </InlineReferencePreview>
            </HoverCardContent>
          ) : null
        }
      </HoverCard>
      <Lightbox
        handle={viewer}
        finalFocus={finalFocus}
        onOpenChange={(open) => {
          if (open) {
            hover.close();
          }
        }}
      >
        <ReferenceViewer
          triggers={triggers}
          resolve={context.resolve}
          viewers={viewers}
          renderActions={renderActions}
        />
      </Lightbox>
    </ReferencePreviewContext>
  );
};

interface ReferencePreviewTriggerProps extends useRender.ComponentProps<"button"> {
  reference: ReferencePreviewItem;
}

/**
 * Opens the shared lightbox on activation, without the quick look. Use it where the trigger
 * already shows the image, such as an attachment tile. It joins the surface's gallery, so the
 * lightbox steps through it together with the mentions.
 */
const ReferenceViewerTrigger = ({
  reference,
  ref,
  ...props
}: ReferencePreviewTriggerProps) => {
  const { viewer, register } = useReferencePreview("ReferenceViewerTrigger");
  const [element, setElement] = useState<HTMLElement | null>(null);
  const { scope, id, kind, label } = reference;

  // Every mounted trigger joins the surface's gallery, in document order.
  useEffect(() => {
    const unregister = element
      ? register(element, { scope, id, kind, label })
      : null;

    return () => {
      unregister?.();
    };
  }, [element, register, scope, id, kind, label]);

  return (
    <LightboxTrigger
      ref={useMergedRefs(ref, setElement)}
      handle={viewer}
      itemId={referenceKey(reference)}
      payload={reference}
      {...props}
    />
  );
};

/**
 * Opens the shared quick look on hover or focus and the lightbox on activation, for triggers that
 * do not show the image themselves, such as a mention. Render it as any button.
 */
const ReferencePreviewTrigger = ({
  reference,
  render,
  ...props
}: ReferencePreviewTriggerProps) => {
  const { hover } = useReferencePreview("ReferencePreviewTrigger");

  return (
    <HoverCardTrigger
      handle={hover}
      payload={reference}
      render={
        <ReferenceViewerTrigger
          reference={reference}
          render={render}
          {...props}
        />
      }
    />
  );
};

/**
 * An image inside a `ReferencePreviewTrigger`, such as an attachment thumbnail. The lightbox grows
 * from it and shrinks back into it, instead of the whole trigger.
 */
const ReferencePreviewImage = ({
  ref,
  alt,
  ...props
}: ComponentProps<"img">) => {
  const trigger = useLightboxTriggerContext();

  return (
    <img
      alt={alt}
      decoding="async"
      {...props}
      ref={useMergedRefs(ref, trigger?.imageRef, trigger?.morphRef)}
    />
  );
};

const attachmentState: Record<
  ReferencePreviewResolution["status"],
  NonNullable<ComponentProps<typeof Attachment>["state"]>
> = {
  denied: "error",
  failed: "error",
  loading: "processing",
  ready: "done",
  unavailable: "error",
};

interface ReferenceAttachmentProps extends Omit<
  ComponentProps<typeof Attachment>,
  "state" | "children" | "tooltip"
> {
  reference: ReferencePreviewItem;
  disabled?: boolean;
  /** Called by the remove badge. Without it the tile has none. */
  onRemove?: () => void;
}

/**
 * A reference as an attachment drawn from the surface's resolution, such as the files of a sent
 * message above its text: an image as a tile that opens in the shared lightbox, with its name
 * and any state in a tooltip, and any other file as a card with its name and state, which opens
 * there too when it has a viewer.
 */
const ReferenceAttachment = ({
  reference,
  disabled,
  onRemove,
  ...props
}: ReferenceAttachmentProps) => {
  const { resolve, viewers } = useReferencePreview("ReferenceAttachment");
  const resolution = resolve(reference);
  const label = resolution.label ?? reference.label;
  const message = statusMessage(resolution);

  const src = thumbnailOf(resolution);

  // An image is a tile that names itself in a tooltip; any other file is a card with its name.
  const tile = isImageReference(reference);

  const opens = tile
    ? src !== undefined
    : viewerOf(viewers, reference, resolution) !== undefined;

  let media = (
    <AttachmentMedia variant={src === undefined ? "icon" : "image"}>
      {src === undefined ? (
        <Icon name={placeholderIcon(reference, resolution.status)} />
      ) : (
        <ReferencePreviewImage key={src} alt="" src={src} />
      )}
    </AttachmentMedia>
  );

  if (opens) {
    media = (
      <AttachmentTrigger
        aria-label={`Open ${label}`}
        render={<ReferenceViewerTrigger reference={reference} />}
      >
        {media}
      </AttachmentTrigger>
    );
  }

  return (
    <Attachment
      {...props}
      state={attachmentState[resolution.status]}
      tooltip={
        tile ? (
          <>
            <span>{label}</span>
            {message !== null && (
              <span className="text-background/70">{message}</span>
            )}
          </>
        ) : undefined
      }
    >
      {media}
      {tile ? (
        <span className="sr-only">
          {message === null ? label : `${label}, ${message}`}
        </span>
      ) : (
        <AttachmentContent>
          <AttachmentTitle>{label}</AttachmentTitle>
          <AttachmentDescription>
            {message ?? resolution.source ?? reference.kind}
          </AttachmentDescription>
        </AttachmentContent>
      )}
      {onRemove && (
        <AttachmentRemove
          disabled={disabled}
          aria-label={`Remove ${label}`}
          onClick={onRemove}
        />
      )}
    </Attachment>
  );
};

// The icon that stands in for a mention's thumbnail is also where the lightbox lands.
const MentionIcon = ({ icon }: { icon: IconName }) => {
  const trigger = useLightboxTriggerContext();

  return (
    <span
      ref={trigger?.morphRef}
      className="inline-flex items-center justify-center [&>svg]:size-full"
    >
      <Icon name={icon} aria-hidden />
    </span>
  );
};

interface ReferenceMentionProps extends Pick<
  ReferencePreviewTriggerProps,
  "reference" | "ref" | "tabIndex"
> {
  /** Outlines the mention, such as while it is the editor's selected node. */
  selected?: boolean;
  /** Called by the remove button, which shows on hover. Without it there is none. */
  onRemove?: () => void;
}

/**
 * A mention in running text, named and styled from the host's current resolution. Its picture or
 * kind icon marks it, so it shows the name alone; `@` is how it is typed, and the text it becomes
 * when it leaves the editor. Outside a `ReferencePreview` it shows its stored label.
 */
const ReferenceMention = ({
  reference,
  ref,
  tabIndex,
  selected = false,
  onRemove,
}: ReferenceMentionProps) => {
  const context = use(ReferencePreviewContext);

  const chip = {
    onRemove,
    "data-selected": selected ? "" : undefined,
    removeTabIndex: tabIndex,
  };

  if (context === null) {
    return (
      <InlineReference
        {...chip}
        media={<Icon name={placeholderIcon(reference, "ready")} aria-hidden />}
      >
        {reference.label}
      </InlineReference>
    );
  }

  const resolution = context.resolve(reference);
  const label = resolution.label ?? reference.label;
  const message = statusMessage(resolution);

  const ariaLabel = message === null ? label : `${label}, ${message}`;

  // A failed upload names what went wrong and offers Retry as its own button.
  if (resolution.status === "failed" && resolution.retry) {
    const { retry } = resolution;

    return (
      <InlineReference
        {...chip}
        state="failed"
        aria-label={ariaLabel}
        media={<Icon name="alert-square" aria-hidden />}
        action={
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  tabIndex={tabIndex}
                  aria-label={`Retry ${label}`}
                  className="size-[1.5em] min-h-0 rounded-sm text-current"
                  onClick={retry}
                />
              }
            >
              <Icon name="refresh-cw" className="size-[1em]" />
            </TooltipTrigger>
            <TooltipContent>Retry upload</TooltipContent>
          </Tooltip>
        }
      >
        {label}
      </InlineReference>
    );
  }

  const thumbnail = thumbnailOf(resolution);

  const triggerProps = { "aria-label": ariaLabel, ref, tabIndex };

  // Without a viewer, such as for an audio file, it has only the quick look.
  const opens =
    isImageReference(reference) ||
    viewerOf(context.viewers, reference, resolution) !== undefined;

  return (
    <InlineReference
      {...chip}
      state={resolution.status}
      media={
        thumbnail === undefined ? (
          <MentionIcon icon={placeholderIcon(reference, resolution.status)} />
        ) : (
          <ReferencePreviewImage key={thumbnail} src={thumbnail} alt="" />
        )
      }
      trigger={
        opens ? (
          <ReferencePreviewTrigger reference={reference} {...triggerProps} />
        ) : (
          <HoverCardTrigger
            handle={context.hover}
            payload={reference}
            render={<ButtonPrimitive {...triggerProps} />}
          />
        )
      }
    >
      {label}
    </InlineReference>
  );
};

export {
  ReferenceAttachment,
  ReferenceMention,
  ReferencePreview,
  ReferencePreviewImage,
  ReferencePreviewTrigger,
  ReferenceViewerTrigger,
  isImageReference,
};

export type {
  ReferenceAttachmentProps,
  ReferenceMentionProps,
  ReferencePreviewProps,
  ReferencePreviewTriggerProps,
  ReferenceViewerProps,
  ReferenceViewers,
};

export type {
  ReferenceFile,
  ReferencePreviewItem,
  ReferencePreviewResolution,
  ReferencePreviewResolver,
} from "@erbium-ui/react/reference-preview";
