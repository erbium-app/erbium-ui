import { Button as ButtonPrimitive } from "@base-ui/react/button";
import type { useRender } from "@base-ui/react/use-render";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  useReferenceGallery,
  collectGallery,
  isMarkdownText,
  matchMediaType,
  referenceKey,
  showsContent,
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
  StreamingResponse,
  StreamingResponseContent,
} from "#blocks/streaming-response";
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
  /** Where it shows: a small `preview` on hover, or `full` in the lightbox. */
  view: "preview" | "full";
}

/**
 * The host's viewers by media type, such as `application/pdf`, or by family, such as `text/*`.
 * Each fills the box it is given, in the quick look and in the lightbox.
 */
type ReferenceViewers = Readonly<
  Record<string, ComponentType<ReferenceViewerProps>>
>;

const noViewers: ReferenceViewers = {};

/** Whether a reference opens as an image, the one kind the lightbox shows by itself. */
const isImageReference = (reference: Pick<ReferencePreviewItem, "kind">) =>
  reference.kind === "image";

type ReferenceContent =
  | {
      type: "image";
      full: NonNullable<ReferencePreviewResolution["full"]>;
      preview?: ReferencePreviewResolution["image"];
    }
  | {
      type: "file";
      viewer: ReferenceViewers[string];
      file: ReferenceFile;
      preview?: ReferencePreviewResolution["image"];
    }
  | { type: "text"; text: string; markdown: boolean };

/*
 * What can be shown of a reference now, or `null`: the one decision behind the quick look, the
 * lightbox and whether a reference opens at all. An image keeps the lightbox's own viewer, with
 * zoom; any other file needs one of the host's. Without one, its picture or the start of its text
 * still makes a quick look.
 */
const contentOf = (
  viewers: ReferenceViewers,
  reference: ReferencePreviewItem,
  resolution: ReferencePreviewResolution
): ReferenceContent | null => {
  if (!showsContent(resolution)) {
    return null;
  }

  const { image, full, text, file } = resolution;

  const viewer =
    file && !isImageReference(reference)
      ? matchMediaType(viewers, file.type)
      : undefined;

  if (file && viewer) {
    return { type: "file", preview: image, file, viewer };
  }

  const largest = full ?? image;

  if (largest) {
    return { type: "image", full: largest, preview: image };
  }

  return text === undefined
    ? null
    : {
        type: "text",
        markdown: isMarkdownText(text, {
          name: reference.label,
          type: file?.type ?? "",
        }),
        text,
      };
};

// Whether the quick look has something to show. The lightbox's larger image is never loaded for it.
const hasQuickLook = (content: ReferenceContent | null) =>
  content !== null &&
  (content.type !== "image" || content.preview !== undefined);

// An image opens in every state, as the lightbox tells why one is missing.
const canOpen = (
  reference: ReferencePreviewItem,
  content: ReferenceContent | null
) => isImageReference(reference) || content?.type === "file";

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
 * The picture a chip or tile draws for a reference: its thumbnail, else the preview image.
 * Every surface reads it here, so a resolver that gives only `image` still shows a picture.
 */
const thumbnailOf = (resolution: ReferencePreviewResolution) => {
  const src = showsContent(resolution)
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

/** The name with any status, for a tooltip. */
const ReferenceTooltip = ({
  reference,
  resolution,
}: {
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
}) => {
  const message = statusMessage(resolution);

  return (
    <>
      <span className="min-w-0 wrap-anywhere">
        {resolution.label ?? reference.label}
      </span>
      {message !== null && (
        <span className="text-background/70">{message}</span>
      )}
    </>
  );
};

/** Text to read: Markdown as `StreamingResponse` renders it, and anything else as it is written. */
const PreviewText = ({ text, markdown }: { text: string; markdown: boolean }) =>
  markdown ? (
    <StreamingResponse text={text}>
      <StreamingResponseContent
        animated={false}
        caret={false}
        className="text-caption"
      />
    </StreamingResponse>
  ) : (
    <div className="whitespace-pre-wrap">{text}</div>
  );

/** What the quick look shows of a reference. */
const QuickLookMedia = ({
  reference,
  content,
}: {
  reference: ReferencePreviewItem;
  content: ReferenceContent;
}) => {
  if (content.type === "text") {
    return (
      <InlineReferencePreviewText>
        <PreviewText text={content.text} markdown={content.markdown} />
      </InlineReferencePreviewText>
    );
  }

  if (content.preview) {
    const { src, alt } = content.preview;

    return (
      <PreviewImage
        key={JSON.stringify([reference.scope, reference.id, src])}
        src={src}
        alt={alt}
      />
    );
  }

  if (content.type === "image") {
    return null;
  }

  const { viewer: Viewer, file } = content;

  return (
    // A viewer taller than the box scrolls in it, as text does.
    <div className="absolute inset-0 overflow-auto overscroll-contain bg-background">
      <Viewer reference={reference} file={file} view="preview" />
    </div>
  );
};

/**
 * A reference's content among other text, in the viewer the quick look would use. A picture or a
 * host's viewer keeps its box, and text runs on. Shows nothing when there is nothing to look at.
 */
const ReferenceContentView = ({
  reference,
  resolution,
}: {
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
}) => {
  const { viewers } = useReferencePreview("ReferenceContentView");
  const content = contentOf(viewers, reference, resolution);

  if (!content || !hasQuickLook(content)) {
    return null;
  }

  return content.type === "text" ? (
    <PreviewText text={content.text} markdown={content.markdown} />
  ) : (
    <InlineReferencePreviewMedia>
      <QuickLookMedia reference={reference} content={content} />
    </InlineReferencePreviewMedia>
  );
};

/** The card every quick look opens in, for a `HoverCard`. */
const QuickLookContent = ({
  children,
  ...props
}: Omit<ComponentProps<typeof HoverCardContent>, "className">) => (
  <HoverCardContent
    side="top"
    sideOffset={6}
    className={previewFrame}
    {...props}
  >
    <InlineReferencePreview>{children}</InlineReferencePreview>
  </HoverCardContent>
);

/** One box of a fixed size for every type, with the name and any status under it. */
const ReferenceCard = ({
  reference,
  resolution,
  children,
}: {
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
  children: ReactNode;
}) => (
  <>
    <InlineReferencePreviewMedia data-state={resolution.status}>
      {children}
    </InlineReferencePreviewMedia>
    <InlineReferencePreviewLabel status={statusMessage(resolution)}>
      {resolution.label ?? reference.label}
    </InlineReferencePreviewLabel>
  </>
);

// Mounts the host's viewer while its slide is in view, so opening one file loads no other.
const FileSlide = ({
  index,
  viewer: Viewer,
  ...props
}: Omit<ReferenceViewerProps, "view"> & {
  index: number;
  viewer: ComponentType<ReferenceViewerProps>;
}) => {
  const { activeIndex } = useLightboxContext();

  return (
    <div
      data-slot="reference-preview-file"
      className="mx-auto size-full max-w-4xl overflow-auto bg-background md:rounded-lg"
    >
      {activeIndex === index && <Viewer {...props} view="full" />}
    </div>
  );
};

const referenceSlide = (
  { key: id, reference, resolution }: GalleryEntry,
  index: number,
  viewers: ReferenceViewers
) => {
  const label = resolution.label ?? reference.label;
  const content = contentOf(viewers, reference, resolution);

  if (content?.type === "file") {
    return {
      id,
      label,
      content: (
        <FileSlide
          index={index}
          viewer={content.viewer}
          reference={reference}
          file={content.file}
        />
      ),
    };
  }

  if (content?.type === "image") {
    const { full, preview } = content;

    return {
      id,
      label,
      content: (
        <LightboxZoom>
          <LightboxMedia width={full.width} height={full.height}>
            <PreviewImage
              key={full.src}
              src={full.src}
              alt={preview?.alt ?? label}
            />
          </LightboxMedia>
        </LightboxZoom>
      ),
    };
  }

  // Opened without anything to show: its state stands in.
  return {
    id,
    label,
    content: (
      <div className="grid h-full place-items-center">
        <InlineReferencePreview className="overflow-hidden rounded-lg bg-popover **:data-[slot=inline-reference-preview-media]:rounded-none">
          <ReferenceCard reference={reference} resolution={resolution}>
            {resolution.status === "loading" ? (
              <Spinner />
            ) : (
              <Icon name={placeholderIcon(reference, resolution.status)} />
            )}
          </ReferenceCard>
        </InlineReferencePreview>
      </div>
    ),
  };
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
    (reference, resolution) => {
      const type = contentOf(viewers, reference, resolution)?.type;

      return type === "image" || type === "file";
    }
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

// Marks a trigger whose reference has nothing to look at.
const tooltipOnly = "[data-quick-look=tooltip]";

/** The card of the trigger under the pointer. */
const QuickLook = ({ reference }: { reference?: ReferencePreviewItem }) => {
  const { resolve, viewers } = useReferencePreview("QuickLook");

  if (!reference) {
    return null;
  }

  const resolution = resolve(reference);
  const content = contentOf(viewers, reference, resolution);

  return content && hasQuickLook(content) ? (
    <QuickLookContent data-slot="reference-preview-hover">
      <ReferenceCard reference={reference} resolution={resolution}>
        {/* Keyed, so moving to another chip starts its text at the top. */}
        <QuickLookMedia
          key={referenceKey(reference)}
          reference={reference}
          content={content}
        />
      </ReferenceCard>
    </QuickLookContent>
  ) : null;
};

interface ReferencePreviewProps {
  /** Looks up the current state of a reference. Return `undefined` for anything unknown. */
  resolve: ReferencePreviewResolver;
  /**
   * Viewers for files that are not images, by media type, such as `{ "application/pdf": Pdf }`.
   * A file with one shows in it on hover, and opens in the lightbox beside the images. Any other
   * shows the start of its text, or its name in a tooltip, and opens nothing. Keep the object
   * stable, such as outside the component.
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
 * quick look, or a tooltip where there is nothing to look at; a click, tap or Enter opens an image, or a file with a viewer, in the lightbox.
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

          // A trigger with only a tooltip takes no card, nor the one of its neighbour.
          if (open && eventDetails.trigger?.matches(tooltipOnly) === true) {
            eventDetails.cancel();
            hover.close();

            return;
          }

          setHoverTrigger(open ? (eventDetails.trigger ?? null) : null);
        }}
      >
        {({ payload }) => <QuickLook reference={payload} />}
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
 * Shows the shared quick look on hover or focus, or the name in a tooltip when there is nothing to
 * look at. Both stay attached, so the trigger is the same element as an upload goes on.
 */
const QuickLookTrigger = ({
  reference,
  ...props
}: Omit<ComponentProps<typeof HoverCardTrigger>, "handle" | "payload"> & {
  reference: ReferencePreviewItem;
}) => {
  const { hover, resolve, viewers } = useReferencePreview("QuickLookTrigger");
  const resolution = resolve(reference);
  const card = hasQuickLook(contentOf(viewers, reference, resolution));

  return (
    <Tooltip disabled={card}>
      <TooltipTrigger
        render={
          <HoverCardTrigger
            handle={hover}
            payload={reference}
            data-quick-look={card ? "card" : "tooltip"}
            {...props}
          />
        }
      />
      <TooltipContent>
        <ReferenceTooltip reference={reference} resolution={resolution} />
      </TooltipContent>
    </Tooltip>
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
}: ReferencePreviewTriggerProps) => (
  <QuickLookTrigger
    reference={reference}
    render={
      <ReferenceViewerTrigger
        reference={reference}
        render={render}
        {...props}
      />
    }
  />
);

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
    : canOpen(reference, contentOf(viewers, reference, resolution));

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
          <ReferenceTooltip reference={reference} resolution={resolution} />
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

  const thumbnail = thumbnailOf(resolution);
  const { retry } = resolution;
  const retryable = resolution.status === "failed" && retry !== undefined;

  let media = (
    <MentionIcon icon={placeholderIcon(reference, resolution.status)} />
  );

  if (retryable) {
    media = <MentionIcon icon="alert-square" />;
  } else if (thumbnail !== undefined) {
    media = <ReferencePreviewImage key={thumbnail} src={thumbnail} alt="" />;
  }

  const triggerProps = { "aria-label": ariaLabel, ref, tabIndex };

  const opens = canOpen(
    reference,
    contentOf(context.viewers, reference, resolution)
  );

  return (
    <InlineReference
      {...chip}
      state={resolution.status}
      media={media}
      // A failed upload keeps its quick look and offers Retry as its own button.
      action={
        retryable && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  tabIndex={tabIndex}
                  aria-label={`Retry ${label}`}
                  data-editor-activate=""
                  className="size-[1.5em] min-h-0 rounded-sm text-current"
                  onClick={retry}
                />
              }
            >
              <Icon name="refresh-cw" className="size-[1em]" />
            </TooltipTrigger>
            <TooltipContent>Retry upload</TooltipContent>
          </Tooltip>
        )
      }
      trigger={
        opens ? (
          <ReferencePreviewTrigger reference={reference} {...triggerProps} />
        ) : (
          <QuickLookTrigger
            reference={reference}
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
  PreviewText,
  QuickLookContent,
  ReferenceAttachment,
  ReferenceContentView,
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
