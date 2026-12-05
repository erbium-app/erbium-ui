import { useMergedRefs } from "@base-ui/utils/useMergedRefs";
import { MessageScroller as MessageScrollerPrimitive } from "@shadcn/react/message-scroller";
import {
  useElementScrollRestoration,
  useHydrated,
  useRouter,
} from "@tanstack/react-router";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./button";
import { Icon } from "./icon";

interface MessageScrollerRestoration {
  scrollRestorationId?: string;
  /** Where Router left the viewport for this history entry, once the page has hydrated. */
  savedTop?: number;
}

const MessageScrollerRestorationContext =
  React.createContext<MessageScrollerRestoration>({});

type MessageScrollerProviderProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Provider
> & {
  /**
   * Names the viewport for Router's scroll restoration, so a reader who comes back through
   * history or a reload finds the conversation where they left it. Give each conversation its
   * own id.
   */
  scrollRestorationId?: string;
};

/*
 * Restores the place Router saved. Its own restore runs as the page renders, before a
 * conversation's messages load, so this one waits for them. The server can't know the place,
 * so it applies after hydration, and the first client render matches the server's.
 */
const MessageScrollerRestoringProvider = ({
  scrollRestorationId,
  defaultScrollPosition,
  ...props
}: MessageScrollerProviderProps & { scrollRestorationId: string }) => {
  const entry = useElementScrollRestoration({ id: scrollRestorationId });
  const savedTop = useHydrated() ? entry?.scrollY : undefined;

  const restoration = React.useMemo(
    () => ({ savedTop, scrollRestorationId }),
    [savedTop, scrollRestorationId]
  );

  return (
    <MessageScrollerRestorationContext value={restoration}>
      <MessageScrollerPrimitive.Provider
        // Opening at the start leaves the scroller free, so it never re-anchors over the place.
        defaultScrollPosition={
          savedTop === undefined ? defaultScrollPosition : "start"
        }
        {...props}
      />
    </MessageScrollerRestorationContext>
  );
};

const MessageScrollerProvider = ({
  scrollRestorationId,
  ...props
}: MessageScrollerProviderProps) => {
  const router = useRouter({ warn: false });

  const restoration = React.useMemo(
    () => ({ scrollRestorationId }),
    [scrollRestorationId]
  );

  // Only a router that restores scroll is asked for a place: asking turns restoration on.
  if (
    scrollRestorationId !== undefined &&
    router?.options.scrollRestoration !== undefined &&
    router.options.scrollRestoration !== false
  ) {
    return (
      <MessageScrollerRestoringProvider
        scrollRestorationId={scrollRestorationId}
        {...props}
      />
    );
  }

  return (
    <MessageScrollerRestorationContext value={restoration}>
      <MessageScrollerPrimitive.Provider {...props} />
    </MessageScrollerRestorationContext>
  );
};

// Keys that only modify another: the Back shortcut can leave them down as the page returns.
const modifierKeys = new Set(["Alt", "Control", "Meta", "Shift"]);

/**
 * Keeps the viewport at `top` while its content settles: a conversation keeps changing size
 * after it renders, as Markdown formats, code highlights and a reply streams. Stops as soon as
 * the reader scrolls it, presses a key or clicks. A sideways wheel isn't the reader scrolling:
 * a trackpad's swipe back keeps sending one after the page returns.
 */
const holdScrollTop = (viewport: HTMLElement, top: number) => {
  const hold = () => {
    viewport.scrollTop = top;
  };

  const resizes = new ResizeObserver(hold);
  const listening = new AbortController();
  const { signal } = listening;

  const release = () => {
    resizes.disconnect();
    listening.abort();
  };

  for (const child of viewport.children) {
    resizes.observe(child);
  }

  viewport.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        release();
      }
    },
    { passive: true, signal }
  );
  viewport.addEventListener("touchmove", release, { passive: true, signal });
  viewport.ownerDocument.addEventListener("pointerdown", release, {
    capture: true,
    signal,
  });
  viewport.ownerDocument.addEventListener(
    "keydown",
    (event) => {
      if (!modifierKeys.has(event.key)) {
        release();
      }
    },
    { capture: true, signal }
  );
  hold();

  return release;
};

const MessageScroller = ({
  className,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Root>) => (
  <MessageScrollerPrimitive.Root
    data-slot="message-scroller"
    className={cn(
      "group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden",
      className
    )}
    {...props}
  />
);

const MessageScrollerViewport = ({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Viewport>) => {
  const { scrollRestorationId, savedTop } = React.use(
    MessageScrollerRestorationContext
  );

  const [viewport, setViewport] = React.useState<HTMLDivElement | null>(null);

  React.useEffect(
    () =>
      viewport === null || savedTop === undefined
        ? undefined
        : holdScrollTop(viewport, savedTop),
    [savedTop, viewport]
  );

  return (
    <MessageScrollerPrimitive.Viewport
      ref={useMergedRefs(ref, setViewport)}
      data-slot="message-scroller-viewport"
      data-scroll-restoration-id={scrollRestorationId}
      className={cn(
        "size-full min-h-0 min-w-0 scroll-fade-y scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible",
        className
      )}
      {...props}
    />
  );
};

const MessageScrollerContent = ({
  className,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Content>) => (
  <MessageScrollerPrimitive.Content
    data-slot="message-scroller-content"
    className={cn("flex h-max min-h-full flex-col gap-section", className)}
    {...props}
  />
);

/*
 * Rows don't skip rendering with `content-visibility: auto`. The scroller measures a row as it
 * mounts to anchor a new turn, and a skipped row reports its placeholder size until the browser
 * renders it, so every new turn landed in the wrong place for a frame.
 */
const MessageScrollerItem = ({
  className,
  scrollAnchor = false,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Item>) => (
  <MessageScrollerPrimitive.Item
    data-slot="message-scroller-item"
    scrollAnchor={scrollAnchor}
    className={cn("min-w-0 shrink-0", className)}
    {...props}
  />
);

const MessageScrollerButton = ({
  direction = "end",
  className,
  children,
  render,
  variant = "secondary",
  size = "icon-sm",
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Button> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) => (
  <MessageScrollerPrimitive.Button
    data-slot="message-scroller-button"
    data-direction={direction}
    data-variant={variant}
    data-size={size}
    direction={direction}
    className={cn(
      "absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-ui-out data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180",
      className
    )}
    render={render ?? <Button variant={variant} size={size} />}
    {...props}
  >
    {children ?? (
      <>
        <Icon name="arrow-down-01" />
        <span className="sr-only">
          {direction === "end" ? "Scroll to end" : "Scroll to start"}
        </span>
      </>
    )}
  </MessageScrollerPrimitive.Button>
);

export {
  MessageScrollerProvider,
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
};

export {
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from "@shadcn/react/message-scroller";
