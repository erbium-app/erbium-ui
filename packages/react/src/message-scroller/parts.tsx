import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { dataFlag, missingContext } from "#internal/dom";

import { MessageScrollerController } from "./controller";
import { EMPTY_SCROLLABLE, EMPTY_VISIBILITY } from "./core";
import type {
  MessageScrollerDefaultScrollPosition,
  MessageScrollerScrollOptions,
  MessageScrollerScrollToMessageOptions,
  MessageScrollerScrollable,
  MessageScrollerVisibility,
} from "./core";

const MessageScrollerContext =
  React.createContext<MessageScrollerController | null>(null);

const useController = (part: string) =>
  React.use(MessageScrollerContext) ??
  missingContext(part, "<MessageScroller.Root>");

/** Marks a scroller whose opening position is not applied yet, so styles can hide it. */
const pendingAttributes = (pending: boolean) => ({
  "data-pending-scroll": dataFlag(pending),
});

const usePlaced = (controller: MessageScrollerController) =>
  React.useSyncExternalStore(
    controller.placed.subscribe,
    controller.placed.get,
    controller.placed.get
  );

// Root

interface MessageScrollerRootProps {
  /**
   * Keep to the end as content grows while the reader is there. Scrolling toward the start lets
   * go; scrolling back into `scrollEndThreshold` of the end, or `scrollToEnd`, follows again.
   * @default false
   */
  autoScroll?: boolean;
  /**
   * Where the transcript opens. `last-anchor` shows the last anchor row near the top, or the end
   * when the last turn fits. Applied once, when the first rows render.
   * @default "end"
   */
  defaultScrollPosition?: MessageScrollerDefaultScrollPosition;
  /**
   * A position to return to, such as one a router saved. It is held while the content settles,
   * until the reader scrolls, and follows from there when it is the end. It can arrive after
   * mount (after hydration), and applies then unless the reader has already moved.
   */
  restoreScrollTop?: number;
  /**
   * How close to the end counts as being there, in pixels: the zone that follows again, and the
   * distance past which the end button shows.
   * @default 80
   */
  scrollEndThreshold?: number;
  /** Space kept between a row and the edge a jump lines it up with, in pixels. @default 0 */
  scrollMargin?: number;
  /** How much of the previous turn shows above a new anchored turn, in pixels. @default 64 */
  scrollPreviousItemPeek?: number;
  /** Called when the view starts or stops following the end. */
  onFollowingChange?: (following: boolean) => void;
}

interface MessageScrollerRootState extends Record<string, unknown> {
  /** The opening position is not applied yet. */
  pendingScroll: boolean;
}

/**
 * Owns the scroller and provides it to the other parts and the hooks. Its element frames the
 * viewport and anything placed over it, such as the end button.
 */
const MessageScrollerRoot = ({
  autoScroll = false,
  defaultScrollPosition = "end",
  restoreScrollTop,
  scrollEndThreshold,
  scrollMargin,
  scrollPreviousItemPeek,
  onFollowingChange,
  render,
  ref,
  ...props
}: MessageScrollerRootProps & useRender.ComponentProps<"div">) => {
  const options = {
    autoScroll,
    defaultScrollPosition,
    onFollowingChange,
    restoreScrollTop,
    scrollEndThreshold,
    scrollMargin,
    scrollPreviousItemPeek,
  };

  // oxlint-disable-next-line react/hook-use-state -- the controller is created once and never replaced; it changes through its own methods.
  const [controller] = React.useState(
    () => new MessageScrollerController(options)
  );

  React.useLayoutEffect(() => {
    controller.setOptions(options);
  });

  React.useEffect(
    () => () => {
      controller.destroy();
    },
    [controller]
  );

  const setRoot = React.useCallback(
    (element: HTMLDivElement | null) => {
      controller.setRoot(element);
    },
    [controller]
  );

  const pendingScroll = !usePlaced(controller);

  const element = useRender({
    defaultTagName: "div",
    props: { ...pendingAttributes(pendingScroll), ...props },
    ref: [ref ?? null, setRoot],
    state: { pendingScroll },
    render,
  });

  return (
    <MessageScrollerContext value={controller}>
      {element}
    </MessageScrollerContext>
  );
};

// Viewport

/**
 * The scrolling element. It is focusable, so keyboard users can scroll the transcript, and it
 * keeps room below the content for an anchored turn. It turns off the browser's own scroll
 * anchoring, which would fight the scroller's.
 */
const MessageScrollerViewport = ({
  children,
  render,
  ref,
  style,
  ...props
}: useRender.ComponentProps<"div">) => {
  const controller = useController("MessageScroller.Viewport");
  const pendingScroll = !usePlaced(controller);

  const setViewport = React.useCallback(
    (element: HTMLDivElement | null) => {
      controller.setViewport(element);
    },
    [controller]
  );

  const setSpacer = React.useCallback(
    (element: HTMLDivElement | null) => {
      controller.setSpacer(element);
    },
    [controller]
  );

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      {
        "aria-label": "Messages",
        children: (
          <>
            {children}
            <div
              ref={setSpacer}
              aria-hidden
              data-message-scroller-spacer=""
              hidden
            />
          </>
        ),
        ...pendingAttributes(pendingScroll),
        role: "region",
        style: { overflowAnchor: "none", ...style },
        tabIndex: 0,
      },
      props
    ),
    ref: [ref ?? null, setViewport],
    render,
  });
};

// Content

/**
 * The transcript as a log: assistive technology announces rows as they are added, not text as
 * it streams in. Set `aria-busy` while a reply streams to announce it once it is complete.
 */
const MessageScrollerContent = ({
  render,
  ...props
}: useRender.ComponentProps<"div">) =>
  useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      { "aria-relevant": "additions", role: "log" },
      props
    ),
    render,
  });

// Item

interface MessageScrollerItemProps {
  /**
   * The row's id for `scrollToMessage` and visibility. Keep it stable: a row with a new id is a
   * new row. Defaults to an id of its own.
   */
  messageId?: string;
  /**
   * A row that starts a turn, such as the reader's prompt. A new anchor row at the end is held
   * near the top while the reply grows below it.
   * @default false
   */
  scrollAnchor?: boolean;
}

const noCleanup = () => {
  // Nothing was registered.
};

const rowAttributes = (id: string, anchor: boolean) => ({
  "data-message-id": id,
  "data-message-scroller-item": "",
  "data-scroll-anchor": dataFlag(anchor),
});

/** One row of the transcript. Rows are measured as they change size. */
const MessageScrollerItem = ({
  messageId,
  scrollAnchor = false,
  render,
  ref,
  ...props
}: MessageScrollerItemProps & useRender.ComponentProps<"div">) => {
  const controller = useController("MessageScroller.Item");
  const ownId = React.useId();
  const id = messageId ?? ownId;
  const [element, setElement] = React.useState<HTMLDivElement | null>(null);

  React.useLayoutEffect(() => {
    if (element === null) {
      return noCleanup;
    }

    controller.register({ anchor: scrollAnchor, element, id });

    return () => {
      controller.unregister(id, element);
    };
  }, [controller, element, id, scrollAnchor]);

  return useRender({
    defaultTagName: "div",
    props: { ...rowAttributes(id, scrollAnchor), ...props },
    ref: [ref ?? null, setElement],
    render,
  });
};

// Button

interface MessageScrollerButtonProps {
  /** Which end the button scrolls to. @default "end" */
  direction?: "start" | "end";
}

interface MessageScrollerButtonState extends Record<string, unknown> {
  /** There is content to scroll to in the button's direction. */
  active: boolean;
  direction: "start" | "end";
}

/**
 * Scrolls to the start or the end, smoothly unless reduced motion is preferred. To the end, it
 * follows from there with `autoScroll`. With nothing to scroll to it stays rendered, so it can
 * animate, but it is inert and out of the focus order.
 */
const buttonAttributes = (active: boolean, direction: "start" | "end") => ({
  "data-active": String(active),
  "data-direction": direction,
});

const MessageScrollerButton = ({
  direction = "end",
  render,
  ...props
}: MessageScrollerButtonProps & useRender.ComponentProps<"button">) => {
  const controller = useController("MessageScroller.Button");
  const scrollable = useMessageScrollerScrollable();
  const active = scrollable[direction];

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        ...buttonAttributes(active, direction),
        inert: !active,
        onClick: () => {
          if (direction === "end") {
            controller.scrollToEnd({ behavior: "smooth" });
          } else {
            controller.scrollToStart({ behavior: "smooth" });
          }
        },
        tabIndex: active ? undefined : -1,
        type: "button",
      },
      props
    ),
    state: { active, direction },
    render,
  });
};

// Hooks

interface MessageScrollerCommands {
  /** Scrolls to the end; with `autoScroll`, the view follows from there. */
  scrollToEnd: (options?: MessageScrollerScrollOptions) => boolean;
  /** Scrolls to the start, and stops following. */
  scrollToStart: (options?: MessageScrollerScrollOptions) => boolean;
  /** Scrolls a row into view, and stops following; a row not rendered yet is scrolled to once it is. */
  scrollToMessage: (
    messageId: string,
    options?: MessageScrollerScrollToMessageOptions
  ) => boolean;
  /**
   * Keeps an element where it is on screen through the layout change that follows, such as a
   * disclosure about to open, and stops following. The reader's next scroll lets it go.
   */
  keep: (element: HTMLElement) => void;
}

/** Commands for the surrounding scroller. */
const useMessageScroller = (): MessageScrollerCommands => {
  const controller = useController("useMessageScroller");

  return React.useMemo(
    () => ({
      keep: controller.keep,
      scrollToEnd: controller.scrollToEnd,
      scrollToMessage: controller.scrollToMessage,
      scrollToStart: controller.scrollToStart,
    }),
    [controller]
  );
};

/** What the reader can scroll to, and whether the view follows the end or holds a turn. */
const useMessageScrollerScrollable = (): MessageScrollerScrollable => {
  const controller = useController("useMessageScrollerScrollable");

  return React.useSyncExternalStore(
    controller.scrollable.subscribe,
    controller.scrollable.get,
    () => EMPTY_SCROLLABLE
  );
};

/** The rows on screen and the turn the reader is in. Measured only while something reads it. */
const useMessageScrollerVisibility = (): MessageScrollerVisibility => {
  const controller = useController("useMessageScrollerVisibility");

  const subscribe = React.useCallback(
    (listener: () => void) => {
      const unsubscribe = controller.visibility.subscribe(listener);
      controller.refresh();

      return unsubscribe;
    },
    [controller]
  );

  return React.useSyncExternalStore(
    subscribe,
    controller.visibility.get,
    () => EMPTY_VISIBILITY
  );
};

export {
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerRoot,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
};

export type {
  MessageScrollerButtonProps,
  MessageScrollerButtonState,
  MessageScrollerCommands,
  MessageScrollerItemProps,
  MessageScrollerRootProps,
  MessageScrollerRootState,
};
