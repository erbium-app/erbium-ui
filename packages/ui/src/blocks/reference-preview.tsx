import { Button as ButtonPrimitive } from "@base-ui/react/button";
import type { useRender } from "@base-ui/react/use-render";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent, ReactNode } from "react";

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
  InlineReferencePreviewActions,
  InlineReferencePreviewLabel,
  InlineReferencePreviewMedia,
} from "#components/inline-reference";
import type { InlineReferenceState } from "#components/inline-reference";
import {
  createPopoverHandle,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "#components/popover";
import type { PopoverHandle } from "#components/popover";
import { Spinner } from "#components/spinner";

/**
 * The identity a mention or thumbnail points at. Matches `EditorReference` from
 * `@erbium-ui/react/editor/reference`, so the same values work in and out of an editor.
 */
interface ReferencePreviewItem {
  scope: string;
  id: string;
  kind: string;
  label: string;
}

/**
 * What the host knows about a reference now. Only a `ready` resolution shows its image, so a
 * stale, revoked or failed preview never shows old media.
 */
interface ReferencePreviewResolution {
  status: InlineReferenceState;
  /** The current name, such as "Image 2". Falls back to the stored label. */
  label?: string;
  /** Where it comes from, such as "Attached" or "Earlier in chat". */
  source?: string;
  /** A preview-sized image. Not the original upload. */
  image?: { src: string; alt: string };
  /** Optional small thumbnail for the inline chip, separate from the preview image. */
  thumbnail?: string;
  /** Upload or processing progress from 0 to 1 while loading. */
  progress?: number;
}

type ReferencePreviewResolver = (
  reference: ReferencePreviewItem
) => ReferencePreviewResolution | undefined;

const unresolved: ReferencePreviewResolution = { status: "unavailable" };

const messages: Record<InlineReferenceState, string | null> = {
  ready: null,
  loading: "Loading preview…",
  unavailable: "No longer available",
  denied: "You don’t have access to this",
  failed: "Couldn’t load the preview",
};

const statusMessage = (resolution: ReferencePreviewResolution) =>
  resolution.status === "loading" && resolution.progress !== undefined
    ? `Uploading ${String(Math.round(resolution.progress * 100))}%`
    : messages[resolution.status];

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
  details: PopoverHandle<ReferencePreviewItem>;
  resolve: (reference: ReferencePreviewItem) => ReferencePreviewResolution;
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

/** The image, or the state that stands in for it, with the name over its lower edge. */
const ReferencePreviewCard = ({
  reference,
  resolution,
}: {
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
}) => {
  const { status, image } = resolution;
  const label = resolution.label ?? reference.label;

  let media: ReactNode = <Icon name="image-01" />;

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
  } else if (status !== "ready") {
    media = <Icon name={status === "denied" ? "lock" : "image-01"} />;
  }

  return (
    <InlineReferencePreviewMedia data-state={status}>
      {media}
      <InlineReferencePreviewLabel>{label}</InlineReferencePreviewLabel>
    </InlineReferencePreviewMedia>
  );
};

const stopEscape = (event: KeyboardEvent<HTMLElement>, close: () => void) => {
  if (event.key === "Escape") {
    // Close this preview only. A chat's own Escape, such as stopping a run, never sees the key.
    event.preventDefault();
    event.stopPropagation();
    close();
  }
};

interface ReferencePreviewProps {
  /** Looks up the current state of a reference. Return `undefined` for anything unknown. */
  resolve: ReferencePreviewResolver;
  /** Host actions in the details, such as saving the image elsewhere. */
  renderActions?: (
    reference: ReferencePreviewItem,
    resolution: ReferencePreviewResolution
  ) => ReactNode;
  children?: ReactNode;
}

/**
 * One hover preview and one details popover shared by every reference trigger inside, such as the
 * mentions in a prompt or message and the thumbnails of its attachments. Hover or focus shows a
 * quick look; a click, tap or Enter opens the details.
 */
const ReferencePreview = ({
  resolve: resolveProp,
  renderActions,
  children,
}: ReferencePreviewProps) => {
  const hover = useMemo(
    () => createHoverCardHandle<ReferencePreviewItem>(),
    []
  );

  const details = useMemo(
    () => createPopoverHandle<ReferencePreviewItem>(),
    []
  );

  const [hoverTrigger, setHoverTrigger] = useState<Element | null>(null);
  const opener = useRef<Element | null>(null);

  const context = useMemo(
    () => ({
      hover,
      details,
      resolve: (reference: ReferencePreviewItem) =>
        resolveProp(reference) ?? unresolved,
    }),
    [hover, details, resolveProp]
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
          if (open && details.isOpen) {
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
              className="w-auto max-w-(--available-width) overflow-hidden p-0 [&_[data-slot=inline-reference-preview-media]]:rounded-none"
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
      <Popover
        handle={details}
        onOpenChange={(open, eventDetails) => {
          if (open) {
            hover.close();
            opener.current = eventDetails.trigger ?? null;
          }
        }}
      >
        {({ payload }) => {
          if (!payload) {
            return null;
          }

          const resolution = context.resolve(payload);
          const message = statusMessage(resolution);

          return (
            <PopoverContent
              side="top"
              sideOffset={6}
              className="w-auto"
              data-slot="reference-preview-details"
              // From an editable surface, focus returns to the text and its selection.
              finalFocus={() =>
                opener.current?.closest<HTMLElement>(
                  "[contenteditable='true']"
                ) ?? true
              }
              onKeyDown={(event) => {
                stopEscape(event, () => {
                  details.close();
                });
              }}
            >
              <InlineReferencePreview>
                <ReferencePreviewCard
                  reference={payload}
                  resolution={resolution}
                />
                <div className="flex min-w-0 flex-col gap-joined">
                  <PopoverTitle className="truncate text-caption font-medium">
                    {resolution.label ?? payload.label}
                  </PopoverTitle>
                  {resolution.source !== undefined || message !== null ? (
                    <PopoverDescription className="text-metadata text-muted-foreground">
                      {[resolution.source, message].filter(Boolean).join(" · ")}
                    </PopoverDescription>
                  ) : null}
                </div>
                {resolution.status === "ready" && renderActions ? (
                  <InlineReferencePreviewActions>
                    {renderActions(payload, resolution)}
                  </InlineReferencePreviewActions>
                ) : null}
              </InlineReferencePreview>
            </PopoverContent>
          );
        }}
      </Popover>
    </ReferencePreviewContext>
  );
};

interface ReferencePreviewTriggerProps extends useRender.ComponentProps<"button"> {
  reference: ReferencePreviewItem;
}

/**
 * Opens the shared quick look on hover or focus and the details on activation. Render it as any
 * button, such as an `AttachmentTrigger` or an `InlineReference`.
 */
const ReferencePreviewTrigger = ({
  reference,
  render,
  ...props
}: ReferencePreviewTriggerProps) => {
  const { hover, details } = useReferencePreview("ReferencePreviewTrigger");

  return (
    <HoverCardTrigger
      handle={hover}
      payload={reference}
      render={
        <PopoverTrigger
          handle={details}
          payload={reference}
          render={render}
          {...props}
        />
      }
    />
  );
};

interface ReferenceMentionProps extends Omit<
  ReferencePreviewTriggerProps,
  "reference" | "render" | "children"
> {
  reference: ReferencePreviewItem;
}

/**
 * A mention in running text, named and styled from the host's current resolution. Outside a
 * `ReferencePreview` it is plain text with its stored label.
 */
const ReferenceMention = ({ reference, ...props }: ReferenceMentionProps) => {
  const context = use(ReferencePreviewContext);

  if (context === null) {
    return <InlineReference>@{reference.label}</InlineReference>;
  }

  const resolution = context.resolve(reference);
  const label = resolution.label ?? reference.label;
  const message = statusMessage(resolution);

  return (
    <ReferencePreviewTrigger
      reference={reference}
      aria-label={message === null ? label : `${label}, ${message}`}
      render={
        <InlineReference
          state={resolution.status}
          media={
            resolution.status === "ready" &&
            resolution.thumbnail !== undefined &&
            resolution.thumbnail !== "" ? (
              <img
                key={resolution.thumbnail}
                src={resolution.thumbnail}
                alt=""
                decoding="async"
              />
            ) : (
              <Icon
                name={resolution.status === "denied" ? "lock" : "image-01"}
                aria-hidden
              />
            )
          }
          render={<ButtonPrimitive />}
        />
      }
      {...props}
    >
      @{label}
    </ReferencePreviewTrigger>
  );
};

export { ReferenceMention, ReferencePreview, ReferencePreviewTrigger };

export type {
  ReferenceMentionProps,
  ReferencePreviewItem,
  ReferencePreviewProps,
  ReferencePreviewResolution,
  ReferencePreviewResolver,
  ReferencePreviewTriggerProps,
};
