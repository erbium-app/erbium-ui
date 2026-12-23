import { MessageScroller as MessageScrollerPrimitive } from "@erbium-ui/react/message-scroller";
import {
  useElementScrollRestoration,
  useHydrated,
  useRouter,
} from "@tanstack/react-router";
import * as React from "react";

import { cn } from "#lib/utils";

import { Button } from "./button";
import { Icon } from "./icon";

/** The id Router saves the viewport's place under, for the viewport to carry. */
const ScrollRestorationIdContext = React.createContext<string | undefined>(
  undefined
);

type MessageScrollerProps = React.ComponentProps<
  typeof MessageScrollerPrimitive.Root
> & {
  /**
   * Names the viewport for TanStack Router's scroll restoration, so a reader who comes back
   * through history or a reload finds the conversation where they left it. Give each
   * conversation its own id. Without a router that restores scroll, the id only names the
   * viewport.
   */
  scrollRestorationId?: string;
};

const rootClassName =
  "group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden";

/*
 * Hands the place Router saved to the scroller, which holds it while the conversation's rows
 * load and settle, until the reader scrolls. The server can't know the place, so it arrives
 * after hydration, and the first client render matches the server's.
 */
const MessageScrollerRestoringRoot = ({
  scrollRestorationId,
  ...props
}: Omit<MessageScrollerProps, "scrollRestorationId"> & {
  scrollRestorationId: string;
}) => {
  const entry = useElementScrollRestoration({ id: scrollRestorationId });
  const restoreScrollTop = useHydrated() ? entry?.scrollY : undefined;

  return (
    <MessageScrollerPrimitive.Root
      restoreScrollTop={restoreScrollTop}
      {...props}
    />
  );
};

/**
 * A chat transcript's scroller: follows a streamed reply while the reader is at the end, holds
 * a new turn near the top, and keeps the reader's place. Frames the viewport and the buttons
 * placed over it.
 */
const MessageScroller = ({
  scrollRestorationId,
  className,
  ...props
}: MessageScrollerProps) => {
  const router = useRouter({ warn: false });

  const rootProps = {
    className: cn(rootClassName, className),
    "data-slot": "message-scroller",
    ...props,
  };

  // Only a router that restores scroll is asked for a place: asking turns restoration on.
  const restores =
    scrollRestorationId !== undefined &&
    router?.options.scrollRestoration !== undefined &&
    router.options.scrollRestoration !== false;

  return (
    <ScrollRestorationIdContext value={scrollRestorationId}>
      {restores ? (
        <MessageScrollerRestoringRoot
          scrollRestorationId={scrollRestorationId}
          {...rootProps}
        />
      ) : (
        <MessageScrollerPrimitive.Root {...rootProps} />
      )}
    </ScrollRestorationIdContext>
  );
};

const MessageScrollerViewport = ({
  className,
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Viewport>) => (
  <MessageScrollerPrimitive.Viewport
    data-slot="message-scroller-viewport"
    data-scroll-restoration-id={React.use(ScrollRestorationIdContext)}
    className={cn(
      "size-full min-h-0 min-w-0 scroll-fade-y scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible",
      className
    )}
    {...props}
  />
);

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
  ...props
}: React.ComponentProps<typeof MessageScrollerPrimitive.Item>) => (
  <MessageScrollerPrimitive.Item
    data-slot="message-scroller-item"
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
    data-variant={variant}
    data-size={size}
    direction={direction}
    className={cn(
      "absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-200 data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-400 data-[active=false]:ease-[cubic-bezier(0.7,0,0.84,0)] data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-ui-out data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full motion-reduce:transition-none rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180",
      className
    )}
    render={render ?? <Button variant={variant} size={size} />}
    {...props}
  >
    {children ?? (
      <>
        <Icon name="chevron-down" />
        <span className="sr-only">
          {direction === "end" ? "Scroll to end" : "Scroll to start"}
        </span>
      </>
    )}
  </MessageScrollerPrimitive.Button>
);

export {
  MessageScroller,
  MessageScrollerViewport,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerButton,
};

export {
  useMessageScroller,
  useMessageScrollerState,
  useMessageScrollerVisibility,
} from "@erbium-ui/react/message-scroller";
