import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import {
  createLightboxHandle,
  Lightbox,
  LightboxCaption,
  LightboxClose,
  LightboxContent,
  LightboxFooter,
  LightboxHeader,
  LightboxItem,
  LightboxMedia,
  LightboxSlide,
  LightboxSlides,
  LightboxTrigger,
  LightboxZoom,
  useLightboxPayload,
} from "#blocks/lightbox";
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
} from "#components/inline-reference";
import type { InlineReferenceState } from "#components/inline-reference";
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
  /**
   * A larger image the lightbox loads when it opens, with its pixel size. Falls back to `image`.
   * Never fetched for the inline mention or the quick look.
   */
  full?: { src: string; width?: number; height?: number };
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
  viewer: ReturnType<typeof createLightboxHandle<ReferencePreviewItem>>;
  resolve: (reference: ReferencePreviewItem) => ReferencePreviewResolution;
  /** Remembers the trigger that opens the lightbox. */
  track: (trigger: Element) => void;
  /** Passes focus returning to a trigger inside an editor on to the text and its selection. */
  handOff: (trigger: HTMLElement) => void;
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
  "w-auto max-w-(--available-width) overflow-hidden p-0 [&_[data-slot=inline-reference-preview-media]]:rounded-none";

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

  const message = statusMessage(resolution);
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
      {message === null ? null : (
        <span className="absolute inset-x-2 top-2 text-center text-metadata">
          {message}
        </span>
      )}
      <InlineReferencePreviewLabel>{label}</InlineReferencePreviewLabel>
    </InlineReferencePreviewMedia>
  );
};

const referenceKey = (reference: ReferencePreviewItem) =>
  JSON.stringify([reference.scope, reference.id]);

/** The lightbox for the reference whose trigger opened it, with any host actions. */
const ReferenceViewer = ({
  resolve,
  renderActions,
}: Pick<ReferencePreviewContextValue, "resolve"> &
  Pick<ReferencePreviewProps, "renderActions">) => {
  const reference = useLightboxPayload<ReferencePreviewItem>();

  if (!reference) {
    return null;
  }

  const resolution = resolve(reference);
  const label = resolution.label ?? reference.label;

  const full: ReferencePreviewResolution["full"] =
    resolution.full ?? resolution.image;

  const ready = resolution.status === "ready" && full !== undefined;

  return (
    <LightboxContent
      aria-label={label}
      data-slot="reference-preview-viewer"
      onKeyDown={(event) => {
        // The lightbox closes itself. A chat's own Escape, such as stopping a run, never sees it.
        if (event.key === "Escape") {
          event.stopPropagation();
        }
      }}
    >
      <LightboxSlides aria-label={label}>
        <LightboxSlide>
          <LightboxItem
            caption={label}
            index={0}
            itemId={referenceKey(reference)}
          >
            {ready ? (
              <LightboxZoom>
                <LightboxMedia width={full.width} height={full.height}>
                  <PreviewImage
                    key={JSON.stringify([referenceKey(reference), full.src])}
                    src={full.src}
                    alt={resolution.image?.alt ?? label}
                  />
                </LightboxMedia>
              </LightboxZoom>
            ) : (
              <div className="grid h-full place-items-center">
                <InlineReferencePreview className="overflow-hidden rounded-lg bg-popover [&_[data-slot=inline-reference-preview-media]]:rounded-none">
                  <ReferencePreviewCard
                    reference={reference}
                    resolution={resolution}
                  />
                </InlineReferencePreview>
              </div>
            )}
          </LightboxItem>
        </LightboxSlide>
      </LightboxSlides>
      <LightboxHeader className="flex justify-end">
        <LightboxClose />
      </LightboxHeader>
      <LightboxFooter className="flex items-center justify-between gap-related">
        <LightboxCaption />
        {resolution.status === "ready" && renderActions ? (
          <div className="flex items-center gap-related">
            {renderActions(reference, resolution)}
          </div>
        ) : null}
      </LightboxFooter>
    </LightboxContent>
  );
};

interface ReferencePreviewProps {
  /** Looks up the current state of a reference. Return `undefined` for anything unknown. */
  resolve: ReferencePreviewResolver;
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
 * quick look; a click, tap or Enter opens the image in the lightbox.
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

  const viewer = useMemo(
    () => createLightboxHandle<ReferencePreviewItem>(),
    []
  );

  const [hoverTrigger, setHoverTrigger] = useState<Element | null>(null);
  const opener = useRef<Element | null>(null);
  const restoring = useRef<Element | null>(null);

  const context = useMemo(
    () => ({
      hover,
      viewer,
      track: (trigger: Element) => {
        opener.current = trigger;
      },
      handOff: (trigger: HTMLElement) => {
        if (restoring.current !== trigger) {
          return;
        }

        restoring.current = null;
        trigger
          .closest<HTMLElement>("[contenteditable='true']")
          ?.focus({ preventScroll: true });
      },
      resolve: (reference: ReferencePreviewItem) =>
        resolveProp(reference) ?? unresolved,
    }),
    [hover, viewer, resolveProp]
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
          if (open && viewer.isOpen) {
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
        onOpenChange={(open) => {
          if (open) {
            hover.close();
            restoring.current = null;
          } else if (
            opener.current?.closest("[contenteditable='true']") !== null
          ) {
            // Focus returns to the trigger, which passes it on to the text and its selection.
            restoring.current = opener.current;
          }
        }}
      >
        <ReferenceViewer
          resolve={context.resolve}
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
 * Opens the shared quick look on hover or focus and the lightbox on activation. Render it as any
 * button, such as an `AttachmentTrigger` or an `InlineReference`.
 */
const ReferencePreviewTrigger = ({
  reference,
  render,
  ...props
}: ReferencePreviewTriggerProps) => {
  const { hover, viewer, track, handOff } = useReferencePreview(
    "ReferencePreviewTrigger"
  );

  return (
    <HoverCardTrigger
      handle={hover}
      payload={reference}
      render={
        <LightboxTrigger
          handle={viewer}
          itemId={referenceKey(reference)}
          payload={reference}
          render={render}
          {...mergeProps<"button">(props, {
            onClick: (event) => {
              track(event.currentTarget);
            },
            onFocus: (event) => {
              handOff(event.currentTarget);
            },
          })}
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
