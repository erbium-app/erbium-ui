import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  ZoomInIcon,
  ZoomOutIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useLightboxContext } from "@ramka/react";
import * as LightboxPrimitive from "@ramka/react/lightbox";
import {
  createContext,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  ComponentProps,
  Dispatch,
  KeyboardEvent,
  ReactNode,
  SetStateAction,
} from "react";
import { createPortal } from "react-dom";

import { Button } from "#components/button";
import { Tooltip, TooltipTrigger, TooltipContent } from "#components/tooltip";
import { Truncate } from "#components/truncate";
import { cn } from "#lib/utils";

import { StepIndicator, StepIndicatorItem } from "./step-indicator";

/*!
 * Adapted from https://chanhdai.com/components/lightbox
 *
 * MIT License
 *
 * Copyright (c) 2026 Chánh Đại
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

type ButtonStyleProps = Pick<ComponentProps<typeof Button>, "variant" | "size">;

type LightboxHandle = LightboxPrimitive.LightboxHandle;

const createLightboxHandle = LightboxPrimitive.createHandle;

type LightboxRootProps = ComponentProps<typeof LightboxPrimitive.Root>;

/* The trigger the close morph lands on is scrolled into view while the lightbox covers the page:
   on every move to another item, and again once it has opened. Paging past the visible part of a
   scrolling strip or transcript therefore closes onto the item in view, in every scroll area
   around the trigger, without a jump. A strip centres the item, so scroll snapping does not pull
   it back toward a wider neighbour. Pass `null` to opt out. */
const scrollTriggerIntoView: LightboxRootProps["scrollTriggerIntoView"] = [
  { behavior: "instant", inline: "center", type: "onChange" },
  { behavior: "instant", inline: "center", type: "onOpenComplete" },
];

/** The companion's size where it last sat on the page, so its place in the lightbox matches. */
interface CompanionSize {
  width: number;
  height: number;
}

/* What a Lightbox shares with its parts: its handle, and where its LightboxCompanion goes. */
const LightboxRootContext = createContext<{
  handle: LightboxHandle;
  slot: HTMLElement | null;
  setSlot: (slot: HTMLElement | null) => void;
  size: CompanionSize | undefined;
  setSize: (size: CompanionSize) => void;
} | null>(null);

const useRootContext = (part: string) => {
  const context = use(LightboxRootContext);

  if (context === null) {
    throw new Error(`<${part}> must be inside <Lightbox>.`);
  }

  return context;
};

/** The lightbox in view inside a `LightboxProvider`. */
interface ActiveLightbox {
  /** The handle passed to its `Lightbox`, or the one it made itself. */
  handle: LightboxHandle;
  /** The item in view. */
  index: number;
}

const LightboxProviderContext = createContext<{
  active: ActiveLightbox | null;
  setActive: Dispatch<SetStateAction<ActiveLightbox | null>>;
} | null>(null);

/**
 * Shows the lightboxes inside one at a time, and tells any part inside which one is in view.
 * While one is in view, the triggers of every other lightbox are disabled, so a control moved
 * under the open image, such as a composer's attachment tile, never stacks a second viewer.
 */
const LightboxProvider = ({ children }: { children?: ReactNode }) => {
  const [active, setActive] = useState<ActiveLightbox | null>(null);
  const value = useMemo(() => ({ active, setActive }), [active]);

  return (
    <LightboxProviderContext value={value}>{children}</LightboxProviderContext>
  );
};

/**
 * The lightbox in view in the `LightboxProvider`, or `null`. It is set as the lightbox mounts,
 * before the image is fitted, so layout that depends on it is in place when the image appears,
 * and it clears once the lightbox has closed. Pass a handle to read only that lightbox.
 */
const useActiveLightbox = (handle?: LightboxHandle) => {
  const active = use(LightboxProviderContext)?.active ?? null;

  return handle === undefined || active?.handle === handle ? active : null;
};

// Tells the provider while this lightbox is mounted, and which item it shows.
const ActiveLightboxReporter = ({ handle }: { handle: LightboxHandle }) => {
  const setActive = use(LightboxProviderContext)?.setActive;
  const { mounted, activeIndex } = useLightboxContext();

  useLayoutEffect(() => {
    const report = mounted ? setActive : undefined;
    report?.({ handle, index: activeIndex });

    return () => {
      report?.((current) => (current?.handle === handle ? null : current));
    };
  }, [setActive, mounted, handle, activeIndex]);

  return null;
};

const Lightbox = ({
  handle: handleProp,
  children,
  ...props
}: LightboxRootProps) => {
  const ownHandle = useMemo(() => createLightboxHandle(), []);
  const handle = handleProp ?? ownHandle;
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [size, setSize] = useState<CompanionSize>();

  const root = useMemo(
    () => ({
      setSize: (next: CompanionSize) => {
        setSize((current) =>
          current?.width === next.width && current.height === next.height
            ? current
            : next
        );
      },
      handle,
      setSlot,
      size,
      slot,
    }),
    [handle, size, slot]
  );

  return (
    <LightboxRootContext value={root}>
      <LightboxPrimitive.Root
        scrollTriggerIntoView={scrollTriggerIntoView}
        handle={handle}
        {...props}
      >
        <ActiveLightboxReporter handle={handle} />
        {children}
      </LightboxPrimitive.Root>
    </LightboxRootContext>
  );
};

// A trigger rendered as another control, such as a full-screen button or an AttachmentTrigger,
// keeps that control's look and data-slot, so the control's own styles still find it.
// While another lightbox is in view, it is disabled: opening its own would stack over that one.
const LightboxTrigger = ({
  className,
  disabled,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Trigger>) => {
  const active = useActiveLightbox();
  const root = use(LightboxRootContext);

  const covered =
    active !== null && active.handle !== (props.handle ?? root?.handle);

  return (
    <LightboxPrimitive.Trigger
      {...(props.render === undefined && { "data-slot": "lightbox-trigger" })}
      disabled={disabled === true || covered}
      className={cn(
        props.render === undefined &&
          "cursor-zoom-in has-[>:is(img,picture):only-child]:image-hairline",
        className
      )}
      {...props}
    />
  );
};

const LightboxPortal = (
  props: ComponentProps<typeof LightboxPrimitive.Portal>
) => <LightboxPrimitive.Portal data-slot="lightbox-portal" {...props} />;

const LightboxBackdrop = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Backdrop>) => (
  <LightboxPrimitive.Backdrop
    data-slot="lightbox-backdrop"
    className={cn(
      "fixed inset-0 isolate z-50 bg-overlay-backdrop opacity-0 not-pointer-coarse:supports-backdrop-filter:backdrop-blur-(--overlay-backdrop-blur,2px) pointer-coarse:bg-background",
      // Pull-snap timing exists only while a cancelled pull springs back.
      "transition-opacity duration-(--lightbox-pull-snap-duration,var(--lightbox-vt-duration,360ms)) ease-(--lightbox-pull-snap-easing,cubic-bezier(0.16,1,0.3,1))",
      "[--lightbox-backdrop-opacity:calc(1-var(--lightbox-pull-progress,0)*0.6)] data-open:opacity-(--lightbox-backdrop-opacity) data-open:starting:opacity-0",
      "data-pulling:transition-none motion-reduce:transition-none",
      className
    )}
    {...props}
  />
);

// What the lightbox and the tooltips inside it both accept.
type LightboxContainer = ComponentProps<typeof TooltipContent>["container"];

/* The lightbox's portal does not pass its container on to Base UI popups, so they read it here. */
const LightboxContainerContext = createContext<LightboxContainer>(undefined);

const LightboxContent = ({
  className,
  onClick,
  onPointerDown,
  container,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Content> & {
  /** Where the lightbox portals, such as a fullscreen element. Defaults to the body. */
  container?: LightboxContainer;
}) => {
  const backdropRef = useRef<HTMLDivElement>(null);

  const backgroundPress = useRef<{
    target: Element;
    x: number;
    y: number;
  } | null>(null);

  return (
    <LightboxContainerContext value={container}>
      <LightboxPortal container={container}>
        <LightboxBackdrop ref={backdropRef} />
        <LightboxPrimitive.Content
          data-slot="lightbox-content"
          className={cn(
            "group/lightbox fixed inset-0 z-50 flex flex-col overscroll-contain opacity-0 outline-none",
            "transition-opacity duration-(--lightbox-vt-duration,360ms) ease-out",
            "motion-reduce:transition-none data-open:opacity-100 data-open:starting:opacity-0",
            // Shared by the slides, header, and footer so they stay aligned.
            "[--lb-safe-bottom:env(safe-area-inset-bottom,0px)] [--lb-safe-top:env(safe-area-inset-top,0px)]",
            // A footer taller than the inset, such as one holding a composer, reserves its height.
            "[--lb-footer-min:calc(4rem+var(--lb-safe-bottom))] [--lb-footer-pad-bottom:calc(0.75rem+var(--lb-safe-bottom))] [--lb-inset-top:calc(4rem+var(--lb-safe-top))] [--lb-inset-x:0px]",
            "md:[--lb-footer-min:calc(4.5rem+var(--lb-safe-bottom))] md:[--lb-inset-top:calc(4.5rem+var(--lb-safe-top))] md:[--lb-inset-x:4.5rem]",
            "has-data-[slot=lightbox-thumbnail-strip]:[--lb-footer-min:calc(8rem+var(--lb-safe-bottom))]",
            // The footer rests at --lb-footer-min and grows with what it holds; the slides clear it
            // either way. The footer's own floor must not read its measured height, or it could
            // grow but never shrink back.
            "[--lb-inset-bottom:max(var(--lb-footer-min),var(--lb-footer-height,0px))]",
            className
          )}
          onPointerDown={(event) => {
            onPointerDown?.(event);
            const { target, clientX, clientY } = event;

            // The scrollport needs to receive touch input even outside the image.
            const onBackground =
              !event.defaultPrevented &&
              event.button === 0 &&
              target instanceof Element &&
              target.matches("[data-ramka-slides], [data-ramka-slide]");

            backgroundPress.current = onBackground
              ? { target, x: clientX, y: clientY }
              : null;
          }}
          onClick={(event) => {
            onClick?.(event);
            const press = backgroundPress.current;
            backgroundPress.current = null;

            if (
              !event.defaultPrevented &&
              press?.target === event.target &&
              Math.hypot(press.x - event.clientX, press.y - event.clientY) < 8
            ) {
              backdropRef.current?.click();
            }
          }}
          {...props}
        />
      </LightboxPortal>
    </LightboxContainerContext>
  );
};

// Keep empty layout boxes transparent to the dialog's native scrim handler.
const LightboxStage = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Stage>) => (
  <LightboxPrimitive.Stage
    data-slot="lightbox-stage"
    className={cn(
      "pointer-events-none [&>:not([data-ramka-slides],[data-ramka-item],[data-ramka-zoom])]:pointer-events-auto",
      className
    )}
    {...props}
  />
);

const LightboxSlides = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Slides>) => (
  <LightboxPrimitive.Slides
    data-slot="lightbox-slides"
    className={cn(
      "pointer-events-auto flex-1 scrollbar-none gap-group md:gap-0 [&::-webkit-scrollbar]:hidden",
      className
    )}
    {...props}
  />
);

const LightboxSlide = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Slide>) => (
  <LightboxPrimitive.Slide
    data-slot="lightbox-slide"
    className={cn(
      "h-full min-w-full flex-[0_0_100%] px-(--lb-inset-x) pt-(--lb-inset-top) pb-(--lb-inset-bottom)",
      className
    )}
    {...props}
  />
);

const LightboxItem = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Item>) => (
  <LightboxPrimitive.Item
    data-slot="lightbox-item"
    className={cn(
      "pointer-events-none [&>:not([data-ramka-zoom])]:pointer-events-auto",
      className
    )}
    {...props}
  />
);

const LightboxZoom = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Zoom>) => (
  <LightboxPrimitive.Zoom
    data-slot="lightbox-zoom"
    // Ramka wraps the media in a full-size div for pan and zoom transforms.
    className={cn(
      "pointer-events-none cursor-zoom-in [&>div>*]:pointer-events-auto",
      className
    )}
    {...props}
  />
);

const LightboxMedia = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Media>) => (
  <LightboxPrimitive.Media
    data-slot="lightbox-media"
    className={cn(
      "pointer-events-auto overflow-hidden md:image-hairline md:rounded-lg [&_img]:select-none",
      className
    )}
    {...props}
  />
);

// Header, footer and controls hide while a pull-to-dismiss gesture runs.
const hideWhilePulling =
  "group-data-pull-dismissing/lightbox:invisible group-data-pull-dismissing/lightbox:opacity-0 group-data-pulling/lightbox:invisible group-data-pulling/lightbox:opacity-0";

const hideWhenTouchZoomed =
  "pointer-coarse:group-data-zoomed/lightbox:invisible pointer-coarse:group-data-zoomed/lightbox:opacity-0";

const LightboxHeader = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="lightbox-header"
    className={cn(
      "pointer-events-none absolute inset-x-0 top-0 z-10 flex h-(--lb-inset-top) items-center justify-end gap-related px-3 pt-(--lb-safe-top) *:pointer-events-auto",
      "transition-opacity duration-200 motion-reduce:transition-none",
      hideWhilePulling,
      hideWhenTouchZoomed,
      className
    )}
    {...props}
  />
);

/* The footer is at least as tall as the bottom inset, and grows with what it holds. Its height is
   published on the content as --lb-footer-height, so the slides fit the media above it rather
   than behind it. It is measured as it mounts, before the open transition captures the layout,
   and again whenever it resizes. It owns the space between the media and what it holds, above and
   below, so no child has to bring a margin and none ends up against the image. */
const LightboxFooter = ({
  className,
  ref,
  ...props
}: ComponentProps<"div">) => {
  const footerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const footer = footerRef.current;

    const content = footer?.closest<HTMLElement>(
      "[data-slot=lightbox-content]"
    );

    let observer: ResizeObserver | undefined;

    if (footer && content) {
      const publish = () => {
        content.style.setProperty(
          "--lb-footer-height",
          `${String(footer.offsetHeight)}px`
        );
      };

      publish();
      observer = new ResizeObserver(publish);
      observer.observe(footer);
    }

    return () => {
      observer?.disconnect();
      content?.style.removeProperty("--lb-footer-height");
    };
  }, []);

  return (
    <div
      ref={useMergedRefs(ref, footerRef)}
      data-slot="lightbox-footer"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-10 flex min-h-(--lb-footer-min) flex-col items-center justify-center gap-related px-4 pt-3 pb-(--lb-footer-pad-bottom) text-center *:pointer-events-auto",
        "transition-opacity duration-200 motion-reduce:transition-none",
        hideWhilePulling,
        "group-data-zoomed/lightbox:invisible group-data-zoomed/lightbox:opacity-0",
        className
      )}
      {...props}
    />
  );
};

/**
 * Something on the page that moves under the open image and back, such as a prompt box. It
 * renders its children here while the lightbox is closed, and in the `LightboxCompanionSlot`
 * while it is open, morphing between the two with the lightbox's own transition. The children
 * keep their React context but mount again in each place, so state that must survive the move
 * lives above them, as a composer's draft lives in `Composer.Root`.
 *
 * It measures what it holds while closed, and keeps that height while the children are away, so
 * nothing behind the lightbox moves. Escape inside the children closes the lightbox, unless they
 * handle it first, such as an open menu.
 */
const LightboxCompanion = ({
  ref,
  children,
  ...props
}: ComponentProps<"div">) => {
  const { open, setOpen } = useLightboxContext();
  const { slot, size, setSize } = useRootContext("LightboxCompanion");
  const holderRef = useRef<HTMLDivElement>(null);
  const away = open && slot !== null;

  useLayoutEffect(() => {
    const holder = holderRef.current;
    let observer: ResizeObserver | undefined;

    if (holder && !away) {
      const measure = () => {
        setSize({ height: holder.offsetHeight, width: holder.offsetWidth });
      };

      measure();
      observer = new ResizeObserver(measure);
      observer.observe(holder);
    }

    return () => {
      observer?.disconnect();
    };
  }, [away, setSize]);

  // A portal's events bubble through the React tree, not the lightbox's, so Escape is passed on.
  const closeOnEscape = (event: KeyboardEvent) => {
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      setOpen(false, { focusVisible: true });
    }
  };

  return (
    <div ref={ref} data-slot="lightbox-companion" {...props}>
      <div
        ref={holderRef}
        data-lightbox-companion={away ? undefined : ""}
        style={away ? { height: size?.height } : undefined}
      >
        {away
          ? createPortal(
              // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a layout-free wrapper that only passes Escape from its children on to the lightbox; the children own the controls.
              <div className="contents" onKeyDown={closeOnEscape}>
                {children}
              </div>,
              slot
            )
          : children}
      </div>
    </div>
  );
};

/**
 * Where the `LightboxCompanion` goes while the lightbox is open, such as in a `LightboxFooter` or
 * a `LightboxGallery`'s children. It takes the companion's size as the lightbox mounts, before the
 * image is fitted above it, so the image does not move when the companion arrives.
 */
const LightboxCompanionSlot = ({
  ref,
  className,
  style,
  ...props
}: ComponentProps<"div">) => {
  const { open } = useLightboxContext();
  const { setSlot, size } = useRootContext("LightboxCompanionSlot");

  return (
    <div
      ref={useMergedRefs(ref, setSlot)}
      data-slot="lightbox-companion-slot"
      data-lightbox-companion={open && size ? "" : undefined}
      className={cn("max-w-full shrink-0 text-start", className)}
      style={{
        ...style,
        height: open ? undefined : size?.height,
        width: size?.width,
      }}
      {...props}
    />
  );
};

const LightboxClose = ({
  className,
  variant = "secondary",
  size = "icon",
  children,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Close> & ButtonStyleProps) => (
  <LightboxPrimitive.Close
    data-slot="lightbox-close"
    render={<Button variant={variant} size={size} />}
    className={cn(hideWhenTouchZoomed, className)}
    {...props}
  >
    {children ?? (
      <>
        <HugeiconsIcon aria-hidden icon={Cancel01Icon} />
        <span className="sr-only">Close</span>
      </>
    )}
  </LightboxPrimitive.Close>
);

const LightboxZoomIn = ({
  className,
  variant = "secondary",
  size = "icon",
  children,
  ...props
}: ComponentProps<typeof LightboxPrimitive.ZoomIn> & ButtonStyleProps) => (
  <LightboxPrimitive.ZoomIn
    data-slot="lightbox-zoom-in"
    render={<Button variant={variant} size={size} />}
    className={cn("pointer-coarse:hidden", className)}
    {...props}
  >
    {children ?? (
      <>
        <HugeiconsIcon aria-hidden icon={ZoomInIcon} />
        <span className="sr-only">Zoom in</span>
      </>
    )}
  </LightboxPrimitive.ZoomIn>
);

const LightboxZoomOut = ({
  className,
  variant = "secondary",
  size = "icon",
  children,
  ...props
}: ComponentProps<typeof LightboxPrimitive.ZoomOut> & ButtonStyleProps) => (
  <LightboxPrimitive.ZoomOut
    data-slot="lightbox-zoom-out"
    render={<Button variant={variant} size={size} />}
    className={cn("pointer-coarse:hidden", className)}
    {...props}
  >
    {children ?? (
      <>
        <HugeiconsIcon aria-hidden icon={ZoomOutIcon} />
        <span className="sr-only">Zoom out</span>
      </>
    )}
  </LightboxPrimitive.ZoomOut>
);

const LightboxPrevious = ({
  className,
  variant = "secondary",
  size = "icon",
  children,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Previous> & ButtonStyleProps) => (
  <LightboxPrimitive.Previous
    data-slot="lightbox-previous"
    render={<Button variant={variant} size={size} />}
    className={cn(
      "absolute inset-s-4 top-1/2 z-10 -translate-y-1/2 max-md:hidden rtl:[&_svg]:rotate-180",
      hideWhilePulling,
      hideWhenTouchZoomed,
      className
    )}
    {...props}
  >
    {children ?? (
      <>
        <HugeiconsIcon aria-hidden icon={ArrowLeft01Icon} />
        <span className="sr-only">Previous</span>
      </>
    )}
  </LightboxPrimitive.Previous>
);

const LightboxNext = ({
  className,
  variant = "secondary",
  size = "icon",
  children,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Next> & ButtonStyleProps) => (
  <LightboxPrimitive.Next
    data-slot="lightbox-next"
    render={<Button variant={variant} size={size} />}
    className={cn(
      "absolute inset-e-4 top-1/2 z-10 -translate-y-1/2 max-md:hidden rtl:[&_svg]:rotate-180",
      hideWhilePulling,
      hideWhenTouchZoomed,
      className
    )}
    {...props}
  >
    {children ?? (
      <>
        <HugeiconsIcon aria-hidden icon={ArrowRight01Icon} />
        <span className="sr-only">Next</span>
      </>
    )}
  </LightboxPrimitive.Next>
);

type LightboxStepIndicatorProps = Omit<
  ComponentProps<typeof StepIndicator>,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "count"
  | "children"
  | "autoplay"
  | "variant"
> & {
  /** Slide titles in gallery order, used for accessible names and tooltips. Defaults to "Slide N". */
  labels?: string[];
};

const LightboxStepIndicator = ({
  labels,
  className,
  ...props
}: LightboxStepIndicatorProps) => {
  const { activeIndex, itemCount, setActiveIndex } = useLightboxContext();
  const container = use(LightboxContainerContext);

  return (
    <div data-slot="lightbox-step-indicator" className={className}>
      <StepIndicator
        aria-label="Choose a slide"
        maxVisible={7}
        {...props}
        variant="dots"
        value={activeIndex}
        count={itemCount}
        onValueChange={(index) => {
          setActiveIndex(index, "button");
        }}
      >
        {Array.from({ length: itemCount }, (_, index) => (
          <Tooltip key={index}>
            <StepIndicatorItem
              index={index}
              label={labels?.[index] ?? `Slide ${index + 1}`}
              render={<TooltipTrigger />}
            />
            <TooltipContent container={container}>
              {labels?.[index] ?? `Slide ${index + 1}`}
            </TooltipContent>
          </Tooltip>
        ))}
      </StepIndicator>
      <LightboxPrimitive.Counter className="sr-only" />
    </div>
  );
};

const LightboxCaption = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Caption>) => {
  const container = use(LightboxContainerContext);

  return (
    <LightboxPrimitive.Caption
      data-slot="lightbox-caption"
      className={cn(
        "max-w-full text-control-sm text-foreground select-text",
        className
      )}
      render={<Truncate tooltip={{ container, side: "bottom" }} />}
      {...props}
    />
  );
};

const LightboxThumbnailGroup = (
  props: ComponentProps<typeof LightboxPrimitive.ThumbnailGroup>
) => (
  <LightboxPrimitive.ThumbnailGroup
    data-slot="lightbox-thumbnail-group"
    {...props}
  />
);

const LightboxThumbnailStrip = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.ThumbnailStrip>) => (
  <LightboxPrimitive.ThumbnailStrip
    data-slot="lightbox-thumbnail-strip"
    className={cn("w-full lightbox-thumbnail-fade py-1", className)}
    {...props}
  />
);

const LightboxThumbnailStripTrack = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.ThumbnailStripTrack>) => (
  <LightboxPrimitive.ThumbnailStripTrack
    data-slot="lightbox-thumbnail-strip-track"
    className={cn("flex w-max items-center gap-related", className)}
    {...props}
  />
);

const LightboxThumbnail = ({
  className,
  ...props
}: ComponentProps<typeof LightboxPrimitive.Thumbnail>) => (
  <LightboxPrimitive.Thumbnail
    data-slot="lightbox-thumbnail"
    className={cn(
      "inline-flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-lg border surface-flat border-transparent p-0.5 outline-none",
      "transition-button duration-150 motion-reduce:transition-none data-active:border-primary",
      "[--image-hairline-inset:calc(1px+(--spacing(0.5)))] [--image-hairline-radius:var(--radius-sm)] has-[>:is(img,picture):only-child]:image-hairline",
      "[&_img]:size-full [&_img]:rounded-sm [&_img]:object-cover",
      className
    )}
    {...props}
  />
);

type LightboxGalleryItem = { id: string; label: string } & (
  | { src: string; alt?: string; width: number; height: number }
  | { content: ReactNode }
);

/** Pair each trigger's itemId with an image id. Custom content can show a missing resource. */
const LightboxGallery = ({
  items,
  label,
  children,
  ...props
}: Omit<ComponentProps<typeof LightboxContent>, "children"> & {
  items: readonly LightboxGalleryItem[];
  label: string;
  /** What goes under the image, such as actions or a `LightboxCompanionSlot`. */
  children?: ReactNode;
}) => (
  <LightboxContent aria-label={label} {...props}>
    <LightboxSlides aria-label={label} aria-roledescription="carousel">
      {items.map((entry, index) => (
        <LightboxSlide key={entry.id}>
          <LightboxItem
            aria-label={`${String(index + 1)} of ${String(items.length)}`}
            aria-roledescription="slide"
            caption={entry.label}
            index={index}
            itemId={entry.id}
          >
            {"content" in entry ? (
              entry.content
            ) : (
              <LightboxZoom>
                <LightboxMedia width={entry.width} height={entry.height}>
                  <img
                    alt={entry.alt ?? entry.label}
                    width={entry.width}
                    height={entry.height}
                    decoding="async"
                    loading="lazy"
                    src={entry.src}
                  />
                </LightboxMedia>
              </LightboxZoom>
            )}
          </LightboxItem>
        </LightboxSlide>
      ))}
    </LightboxSlides>
    {/* The name sits with the dots that place it, opposite Close; the footer is left to actions. */}
    <LightboxHeader className="grid grid-cols-[1fr_auto_1fr]">
      <LightboxCaption className="justify-self-start ps-1" />
      {items.length > 1 ? (
        <LightboxStepIndicator labels={items.map((item) => item.label)} />
      ) : (
        <div />
      )}
      <LightboxClose className="justify-self-end" />
    </LightboxHeader>
    {items.length > 1 ? (
      <>
        <LightboxPrevious />
        <LightboxNext />
      </>
    ) : null}
    {children === undefined || children === null ? null : (
      <LightboxFooter>{children}</LightboxFooter>
    )}
  </LightboxContent>
);

export {
  LightboxGallery,
  createLightboxHandle,
  Lightbox,
  LightboxBackdrop,
  LightboxCaption,
  LightboxClose,
  LightboxCompanion,
  LightboxCompanionSlot,
  LightboxContent,
  LightboxStepIndicator,
  LightboxFooter,
  LightboxHeader,
  LightboxItem,
  LightboxMedia,
  LightboxNext,
  LightboxPortal,
  LightboxPrevious,
  LightboxSlide,
  LightboxSlides,
  LightboxStage,
  LightboxThumbnail,
  LightboxThumbnailGroup,
  LightboxThumbnailStrip,
  LightboxThumbnailStripTrack,
  LightboxTrigger,
  LightboxZoom,
  LightboxZoomIn,
  LightboxZoomOut,
};

export { LightboxProvider, useActiveLightbox };

export {
  useLightboxContext,
  useLightboxPayload,
  useLightboxTriggerContext,
} from "@ramka/react";

export type {
  ActiveLightbox,
  LightboxGalleryItem,
  LightboxHandle,
  LightboxStepIndicatorProps,
};
