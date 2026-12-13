import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { mergeProps } from "@base-ui/react/merge-props";
import type { useRender } from "@base-ui/react/use-render";
import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  createContext,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentProps, ReactNode } from "react";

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
  LightboxNext,
  LightboxPrevious,
  LightboxSlide,
  LightboxSlides,
  LightboxStepIndicator,
  LightboxTrigger,
  LightboxZoom,
  useLightboxContext,
  useLightboxPayload,
  useLightboxTriggerContext,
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
  /** Adds a mounted trigger to the lightbox gallery. Returns the cleanup. */
  register: (trigger: Element, reference: ReferencePreviewItem) => () => void;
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

interface GalleryEntry {
  key: string;
  reference: ReferencePreviewItem;
  resolution: ReferencePreviewResolution;
}

// Sorts triggers in document order. The position is a bit mask, so it needs a bitwise test.
const precedes = (a: Element, b: Element) => {
  if (a === b) {
    return 0;
  }

  // oxlint-disable-next-line eslint/no-bitwise, sonarjs/bitwise-operators -- compareDocumentPosition returns flags.
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING
    ? 1
    : -1;
};

const withTrigger =
  (trigger: Element, reference: ReferencePreviewItem) =>
  (current: ReadonlyMap<Element, ReferencePreviewItem>) =>
    new Map(current).set(trigger, reference);

const withoutTrigger =
  (trigger: Element) =>
  (current: ReadonlyMap<Element, ReferencePreviewItem>) => {
    const next = new Map(current);
    next.delete(trigger);

    return next;
  };

/**
 * Every distinct reference whose triggers are mounted, in document order. Repeated mentions and a
 * thumbnail of the same image share one slide. Only ready images join, plus the opened reference
 * so its state shows even when it has no image.
 */
const collectGallery = (
  triggers: ReadonlyMap<Element, ReferencePreviewItem>,
  opened: ReferencePreviewItem,
  resolve: ReferencePreviewContextValue["resolve"]
) => {
  const openedKey = referenceKey(opened);
  const gallery: GalleryEntry[] = [];
  const seen = new Set<string>();

  for (const [, reference] of [...triggers].toSorted(([a], [b]) =>
    precedes(a, b)
  )) {
    const key = referenceKey(reference);
    const resolution = resolve(reference);

    const viewable =
      resolution.status === "ready" &&
      (resolution.full ?? resolution.image) !== undefined;

    if (!seen.has(key) && (viewable || key === openedKey)) {
      seen.add(key);
      gallery.push({ key, reference, resolution });
    }
  }

  if (!seen.has(openedKey)) {
    gallery.push({
      key: openedKey,
      reference: opened,
      resolution: resolve(opened),
    });
  }

  return gallery;
};

const ReferenceSlide = ({
  key: itemId,
  reference,
  resolution,
}: GalleryEntry) => {
  const label = resolution.label ?? reference.label;

  const full: ReferencePreviewResolution["full"] =
    resolution.full ?? resolution.image;

  return resolution.status === "ready" && full !== undefined ? (
    <LightboxZoom>
      <LightboxMedia width={full.width} height={full.height}>
        <PreviewImage
          key={JSON.stringify([itemId, full.src])}
          src={full.src}
          alt={resolution.image?.alt ?? label}
        />
      </LightboxMedia>
    </LightboxZoom>
  ) : (
    <div className="grid h-full place-items-center">
      <InlineReferencePreview className="overflow-hidden rounded-lg bg-popover [&_[data-slot=inline-reference-preview-media]]:rounded-none">
        <ReferencePreviewCard reference={reference} resolution={resolution} />
      </InlineReferencePreview>
    </div>
  );
};

/** The caption and host actions of the slide in view. */
const ReferenceViewerFooter = ({
  gallery,
  renderActions,
}: { gallery: GalleryEntry[] } & Pick<
  ReferencePreviewProps,
  "renderActions"
>) => {
  const { activeIndex } = useLightboxContext();
  const active = gallery.at(activeIndex);

  return (
    <LightboxFooter>
      <LightboxCaption />
      {active?.resolution.status === "ready" && renderActions ? (
        <div className="flex items-center gap-related">
          {renderActions(active.reference, active.resolution)}
        </div>
      ) : null}
    </LightboxFooter>
  );
};

/** One gallery of every referenced image on the surface, opened at the activated reference. */
const ReferenceViewer = ({
  triggers,
  resolve,
  renderActions,
}: {
  triggers: ReadonlyMap<Element, ReferencePreviewItem>;
} & Pick<ReferencePreviewContextValue, "resolve"> &
  Pick<ReferencePreviewProps, "renderActions">) => {
  const opened = useLightboxPayload<ReferencePreviewItem>();

  if (!opened) {
    return null;
  }

  const gallery = collectGallery(triggers, opened, resolve);

  const labels = gallery.map(
    ({ reference, resolution }) => resolution.label ?? reference.label
  );

  return (
    <LightboxContent
      aria-label="Referenced images"
      data-slot="reference-preview-viewer"
      onKeyDown={(event) => {
        // The lightbox closes itself. A chat's own Escape, such as stopping a run, never sees it.
        if (event.key === "Escape") {
          event.stopPropagation();
        }
      }}
    >
      <LightboxSlides
        aria-label="Referenced images"
        aria-roledescription="carousel"
      >
        {gallery.map((entry, index) => (
          <LightboxSlide key={entry.key}>
            <LightboxItem
              aria-label={`${String(index + 1)} of ${String(gallery.length)}`}
              aria-roledescription="slide"
              caption={labels[index]}
              index={index}
              itemId={entry.key}
            >
              <ReferenceSlide {...entry} />
            </LightboxItem>
          </LightboxSlide>
        ))}
      </LightboxSlides>
      <LightboxHeader className="grid grid-cols-[1fr_auto_1fr]">
        <div />
        {gallery.length > 1 ? (
          <LightboxStepIndicator labels={labels} />
        ) : (
          <div />
        )}
        <LightboxClose className="justify-self-end" />
      </LightboxHeader>
      {gallery.length > 1 ? (
        <>
          <LightboxPrevious />
          <LightboxNext />
        </>
      ) : null}
      <ReferenceViewerFooter gallery={gallery} renderActions={renderActions} />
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

  const [triggers, setTriggers] = useState<
    ReadonlyMap<Element, ReferencePreviewItem>
  >(() => new Map());

  const context = useMemo(
    () => ({
      hover,
      viewer,
      register: (trigger: Element, reference: ReferencePreviewItem) => {
        setTriggers(withTrigger(trigger, reference));

        return () => {
          setTriggers(withoutTrigger(trigger));
        };
      },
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
          triggers={triggers}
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
  const { hover, viewer, register, track, handOff } = useReferencePreview(
    "ReferencePreviewTrigger"
  );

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
    <HoverCardTrigger
      ref={setElement}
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

// The icon that stands in for a mention's thumbnail is also where the lightbox lands.
const MentionIcon = ({ status }: { status: InlineReferenceState }) => {
  const trigger = useLightboxTriggerContext();

  return (
    <span
      ref={trigger?.morphRef}
      className="inline-flex items-center justify-center [&>svg]:size-full"
    >
      <Icon name={status === "denied" ? "lock" : "image-01"} aria-hidden />
    </span>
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
              <ReferencePreviewImage
                key={resolution.thumbnail}
                src={resolution.thumbnail}
                alt=""
              />
            ) : (
              <MentionIcon status={resolution.status} />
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

export {
  ReferenceMention,
  ReferencePreview,
  ReferencePreviewImage,
  ReferencePreviewTrigger,
};

export type {
  ReferenceMentionProps,
  ReferencePreviewItem,
  ReferencePreviewProps,
  ReferencePreviewResolution,
  ReferencePreviewResolver,
  ReferencePreviewTriggerProps,
};
