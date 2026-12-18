import { prefersReducedMotion } from "#reduced-motion/core";

import {
  DEFAULT_SCROLL_END_THRESHOLD,
  DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
  EMPTY_STATE,
  EMPTY_VISIBILITY,
  END_SLACK,
  GESTURE_WINDOW_MS,
  LAYOUT_WINDOW_MS,
  POSITION_EPSILON,
  SMOOTH_SCROLL_TIMEOUT_MS,
  alignedScrollTop,
  clampScrollTop,
  distanceFromEnd,
  endScrollTop,
  keyDirection,
  maxScrollTop,
  roomFor,
  sameState,
  sameVisibility,
} from "./core";
import type {
  MessageScrollerDefaultScrollPosition,
  MessageScrollerMode,
  MessageScrollerScrollOptions,
  MessageScrollerScrollToMessageOptions,
  MessageScrollerState,
  MessageScrollerVisibility,
} from "./core";
import { Store } from "./store";

interface MessageScrollerOptions {
  autoScroll: boolean;
  defaultScrollPosition: MessageScrollerDefaultScrollPosition;
  restoreScrollTop?: number;
  scrollEndThreshold: number;
  scrollPreviousItemPeek: number;
  onFollowingChange?: (following: boolean) => void;
}

/** Options as parts pass them: an option left `undefined` takes its default. */
type MessageScrollerOptionsInput = {
  [Key in keyof MessageScrollerOptions]?:
    | MessageScrollerOptions[Key]
    | undefined;
};

const DEFAULT_OPTIONS: MessageScrollerOptions = {
  autoScroll: false,
  defaultScrollPosition: "end",
  scrollEndThreshold: DEFAULT_SCROLL_END_THRESHOLD,
  scrollPreviousItemPeek: DEFAULT_SCROLL_PREVIOUS_ITEM_PEEK,
};

interface Row {
  id: string;
  element: HTMLElement;
  anchor: boolean;
}

/** An element held where it is on screen: `offset` is its top below the viewport's top. */
interface Held {
  element: HTMLElement;
  offset: number;
}

const now = () => globalThis.performance?.now() ?? Date.now();

const FIELD_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA"]);

/** Whether the element is a field that keys type into, where they do not scroll the view. */
const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || FIELD_TAGS.has(target.tagName));

/** The element's top in the viewport's scrolled content. */
const contentTop = (element: HTMLElement, viewport: HTMLElement) =>
  element.getBoundingClientRect().top -
  viewport.getBoundingClientRect().top +
  viewport.scrollTop;

/** The defined options, with the current values for the rest. */
const withDefaults = (
  current: MessageScrollerOptions,
  input: MessageScrollerOptionsInput
): MessageScrollerOptions => {
  const next = { ...current };

  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      Object.assign(next, { [key]: value });
    }
  }

  // These two can be taken away again.
  next.restoreScrollTop = input.restoreScrollTop;
  next.onFollowingChange = input.onFollowingChange;

  return next;
};

const OPTION_KEYS = [
  "autoScroll",
  "defaultScrollPosition",
  "restoreScrollTop",
  "scrollEndThreshold",
  "scrollPreviousItemPeek",
  "onFollowingChange",
] as const satisfies readonly (keyof MessageScrollerOptions)[];

const sameOptions = (a: MessageScrollerOptions, b: MessageScrollerOptions) =>
  OPTION_KEYS.every((key) => Object.is(a[key], b[key]));

/** Elements that open and close content: a disclosure's trigger, or a `<details>` summary. */
const DISCLOSURE_SELECTOR = "[aria-expanded], summary";

/** The marker every row carries, so rows are read in document order. */
const ROW_SELECTOR = "[data-message-scroller-item]";

/**
 * Whether a nested scroller between `target` and the viewport can still scroll toward the start,
 * so a wheel or touch over it belongs to it and not to the transcript (a long code block).
 */
const nestedCanScrollUp = (
  target: EventTarget | null,
  viewport: HTMLElement
) => {
  let element = target instanceof Element ? target : null;

  while (element !== null && element !== viewport) {
    if (
      element instanceof HTMLElement &&
      element.scrollTop > 0 &&
      element.scrollHeight > element.clientHeight
    ) {
      const { overflowY } = getComputedStyle(element);

      if (overflowY === "auto" || overflowY === "scroll") {
        return true;
      }
    }

    element = element.parentElement;
  }

  return false;
};

/** Whether input over `target` scrolls the transcript toward the start, not a nested scroller. */
const scrollsUp = (target: EventTarget | null, viewport: HTMLElement) =>
  maxScrollTop(viewport) > 0 && !nestedCanScrollUp(target, viewport);

/**
 * The scroller's state and its DOM. It measures the viewport and its rows, reads the reader's
 * input, and writes the scroll position. Components hand it their elements and options; it has
 * no React in it.
 */
class MessageScrollerController {
  options = DEFAULT_OPTIONS;

  readonly state = new Store<MessageScrollerState>(EMPTY_STATE, sameState);

  readonly visibility = new Store<MessageScrollerVisibility>(
    EMPTY_VISIBILITY,
    sameVisibility
  );

  /** False until the opening position is applied. */
  readonly placed: Store<boolean>;

  #root: HTMLElement | null = null;
  #viewport: HTMLElement | null = null;
  #spacer: HTMLElement | null = null;
  #listening: AbortController | null = null;
  #resizes: ResizeObserver | null = null;

  readonly #rows = new Map<string, Row>();
  #ordered: Row[] = [];
  #orderDirty = false;
  /** Every id shown so far: a row is new once, even when it remounts. */
  readonly #known = new Set<string>();
  /** The opening position has been applied. */
  #opened = false;
  #flushQueued = false;

  #mode: MessageScrollerMode = "reading";
  /** Room reserved below the content, so an anchored turn can sit near the top. */
  #reserved = 0;
  /** In `anchored` mode, the turn held near the top. */
  #anchor: Held | null = null;
  /** In `reading` mode, the row whose place on screen layout changes keep. */
  #keep: Held | null = null;
  /** The content's height at the last layout, to tell growth from shrinking. */
  #contentHeight = 0;
  #lastTop = 0;
  /** The position this controller last wrote, so its own scroll event is not the reader's. */
  #expectedTop: number | null = null;

  #gestureUntil = 0;
  #layoutUntil = 0;
  #scrollbarHeld = false;
  /** A press inside the content: while the pointer is down, the pressed row keeps its place. */
  #press: Held | null = null;
  #touchY: number | null = null;
  /** The reader has acted, so a restore that arrives late no longer applies. */
  #interacted = false;

  #smooth: { toEnd: boolean; timer: ReturnType<typeof setTimeout> } | null =
    null;
  #restoreTop: number | null = null;
  #pendingJump: {
    id: string;
    options: MessageScrollerScrollToMessageOptions | undefined;
  } | null = null;

  constructor(options: MessageScrollerOptionsInput = {}) {
    this.options = withDefaults(DEFAULT_OPTIONS, options);
    this.#restoreTop = this.options.restoreScrollTop ?? null;
    this.placed = new Store(this.#placedAtStart(), Object.is);
  }

  /** Placed from the start: the transcript opens at its top, and nothing waits to be restored. */
  #placedAtStart() {
    return (
      this.options.defaultScrollPosition === "start" &&
      this.options.restoreScrollTop === undefined
    );
  }

  // Elements

  setRoot(element: HTMLElement | null) {
    this.#root = element;
    this.#writeAttributes();
  }

  setSpacer(element: HTMLElement | null) {
    this.#spacer = element;
  }

  setViewport(viewport: HTMLElement | null) {
    if (viewport === this.#viewport) {
      return;
    }

    this.#listening?.abort();
    this.#resizes?.disconnect();
    this.#cancelSmooth();
    this.#listening = null;
    this.#resizes = null;
    this.#viewport = viewport;

    if (viewport === null) {
      return;
    }

    this.#lastTop = viewport.scrollTop;
    // Flush even without rows, so an empty transcript is placed.
    this.#orderDirty = true;
    this.#listen(viewport);
    this.#writeAttributes();
    this.#queueFlush();
  }

  register(row: Row) {
    const current = this.#rows.get(row.id);

    if (current !== undefined && current.element !== row.element) {
      this.#resizes?.unobserve(current.element);
    }

    this.#rows.set(row.id, row);
    this.#resizes?.observe(row.element);
    this.#orderDirty = true;
    this.#queueFlush();
  }

  unregister(id: string, element: HTMLElement) {
    if (this.#rows.get(id)?.element !== element) {
      return;
    }

    this.#rows.delete(id);
    this.#resizes?.unobserve(element);
    this.#orderDirty = true;
    this.#queueFlush();
  }

  setOptions(next: MessageScrollerOptionsInput) {
    const previous = this.options;
    this.options = withDefaults(previous, next);

    // The root renders with every streamed token: unchanged options do nothing.
    if (sameOptions(previous, this.options)) {
      return;
    }

    const restore = this.options.restoreScrollTop;

    // A place to restore arrives after hydration; it applies unless the reader moved first.
    if (
      restore !== undefined &&
      restore !== previous.restoreScrollTop &&
      !this.#interacted
    ) {
      this.#startRestore(restore);
    }

    if (previous.autoScroll && !this.options.autoScroll) {
      if (this.#mode === "following") {
        this.#setMode("reading");
        this.#captureKeep();
      }
    } else if (
      !previous.autoScroll &&
      this.options.autoScroll &&
      this.#mode === "reading" &&
      this.#distance() <= END_SLACK
    ) {
      this.#setMode("following");
    }

    this.#publish();
  }

  // Commands

  /** Scrolls to the end of the content. With `autoScroll`, the view follows it from there. */
  scrollToEnd = (options?: MessageScrollerScrollOptions) => {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    this.#pendingJump = null;
    this.#setReserved(0);
    this.#setMode(this.options.autoScroll ? "following" : "reading");

    if (this.#smoothly(options)) {
      this.#startSmooth(endScrollTop(viewport, 0), true);
    } else {
      this.#write(endScrollTop(viewport, 0));
      this.#captureKeep();
    }

    this.#publish();
  };

  /** Scrolls to the start of the transcript, and stops following. */
  scrollToStart = (options?: MessageScrollerScrollOptions) => {
    if (this.#viewport === null) {
      return;
    }

    this.#pendingJump = null;
    this.#setMode("reading");

    if (this.#smoothly(options)) {
      this.#startSmooth(0, false);
    } else {
      this.#write(0);
      this.#captureKeep();
    }

    this.#publish();
  };

  /**
   * Scrolls a row into view, and stops following. A row that is not rendered yet is scrolled to
   * when it registers; the call returns `false` then.
   */
  scrollToMessage = (
    id: string,
    options?: MessageScrollerScrollToMessageOptions
  ) => {
    const row = this.#rows.get(id);
    const viewport = this.#viewport;

    if (row === undefined || viewport === null) {
      this.#pendingJump = { id, options };

      return false;
    }

    this.#pendingJump = null;
    this.#setMode("reading");

    const rect = row.element.getBoundingClientRect();
    const rowTop = rect.top - viewport.getBoundingClientRect().top;
    const scrollMargin = options?.scrollMargin ?? 0;

    const target = alignedScrollTop({
      align: options?.align ?? "start",
      clientHeight: viewport.clientHeight,
      rowHeight: rect.height,
      rowTop: rowTop + viewport.scrollTop,
      scrollMargin,
    });

    // Room reserved for an anchored turn would let the jump land past the content.
    this.#setReserved(0);

    if (this.#smoothly(options)) {
      this.#startSmooth(target, false);
    } else {
      this.#write(target);
      this.#captureKeep();
    }

    this.#publish();

    return true;
  };

  /**
   * Keeps an element where it is on screen through the layout change that follows, such as a
   * disclosure about to open, and stops following. The reader's next scroll lets it go.
   */
  keep = (element: HTMLElement) => {
    const viewport = this.#viewport;

    if (viewport === null || !viewport.contains(element)) {
      return;
    }

    this.#cancelSmooth();
    this.#setMode("reading");
    this.#keep = {
      element,
      offset:
        element.getBoundingClientRect().top -
        viewport.getBoundingClientRect().top,
    };
    this.#publish();
  };

  // Layout

  /** Applies the mode to the current layout. Runs after rows change and on every resize. */
  layout = () => {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    if (this.#orderDirty) {
      this.#flushRows();
    }

    const contentHeight = viewport.scrollHeight - this.#reserved;
    const shrank = contentHeight < this.#contentHeight - POSITION_EPSILON;
    this.#contentHeight = contentHeight;

    switch (this.#mode) {
      case "following": {
        if (this.#press !== null) {
          this.#hold(this.#press);
        } else if (this.#smooth === null) {
          this.#write(endScrollTop(viewport, this.#reserved));
        }

        break;
      }

      case "anchored": {
        this.#layoutAnchored(viewport);
        break;
      }

      case "restoring": {
        this.#layoutRestoring(viewport);
        break;
      }

      case "reading": {
        const held = this.#press ?? this.#keep;

        if (held !== null && this.#smooth === null) {
          this.#hold(held);
        }

        this.#drainReserved(viewport);

        // A collapse that brings the end into view leaves nothing below to read.
        if (
          shrank &&
          this.options.autoScroll &&
          this.#reserved === 0 &&
          this.#distance() <= END_SLACK
        ) {
          this.#setMode("following");
        }

        break;
      }

      default:
    }

    this.#publish();
  };

  #queueFlush() {
    if (this.#flushQueued) {
      return;
    }

    this.#flushQueued = true;

    // Rows register in layout effects; the microtask runs after them all, before paint.
    queueMicrotask(() => {
      this.#flushQueued = false;
      this.layout();
    });
  }

  /** Orders the rows, applies the opening position, and anchors a new turn at the end. */
  #flushRows() {
    this.#orderDirty = false;

    const previous = this.#ordered;

    const byElement = new Map(
      [...this.#rows.values()].map((row) => [row.element, row])
    );

    this.#ordered = [
      ...(this.#viewport?.querySelectorAll<HTMLElement>(ROW_SELECTOR) ?? []),
    ].flatMap((element) => {
      const row = byElement.get(element);

      return row === undefined ? [] : [row];
    });

    const hadRows = previous.length > 0;
    const fresh = this.#ordered.filter((row) => !this.#known.has(row.id));

    for (const row of fresh) {
      this.#known.add(row.id);
    }

    // Every row replaced at once is another conversation in the same scroller: open it afresh.
    const replaced =
      hadRows && fresh.length > 0 && fresh.length === this.#ordered.length;

    if (replaced) {
      this.#reopen();
    } else if (this.#opened) {
      // A new anchor at the end, with only new rows after it, is a turn the reader started.
      const isFresh = new Set(fresh);
      let tail = this.#ordered.length;

      for (const row of this.#ordered.toReversed()) {
        if (!isFresh.has(row)) {
          break;
        }

        tail -= 1;
      }

      // The last anchor among the new rows at the end, so a send with its reply anchors once.
      const turn = this.#ordered.slice(tail).findLast((row) => row.anchor);

      if (turn !== undefined) {
        this.#anchorTurn(turn);
      }
    } else if (this.#ordered.length > 0 || this.#restoreTop !== null) {
      this.#open();
    } else if (this.options.restoreScrollTop === undefined) {
      // An empty transcript is placed: its first rows are new turns, not an opening.
      this.#opened = true;
      this.placed.set(true);
    }

    const jump = this.#pendingJump;

    if (jump !== null && this.#rows.has(jump.id)) {
      this.scrollToMessage(jump.id, jump.options);
    }
  }

  #open() {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    this.#opened = true;
    this.placed.set(true);

    if (this.#restoreTop !== null) {
      this.#setMode("restoring");
      this.#layoutRestoring(viewport);

      return;
    }

    const position = this.options.defaultScrollPosition;
    const end = endScrollTop(viewport, this.#reserved);

    if (position === "start") {
      this.#setMode("reading");
      this.#write(0);
      this.#captureKeep();

      return;
    }

    const anchor =
      position === "last-anchor"
        ? this.#ordered.findLast((row) => row.anchor)
        : undefined;

    if (anchor !== undefined) {
      const top = contentTop(anchor.element, viewport) - this.#anchorOffset();

      // A last turn that fits the view opens at the end, with the turn above peeking.
      if (top < end - END_SLACK) {
        this.#setMode("reading");
        this.#write(top);
        this.#captureKeep();

        return;
      }
    }

    this.#setMode(this.options.autoScroll ? "following" : "reading");
    this.#write(end);
    this.#captureKeep();
  }

  /** Opens another conversation: the reader has not acted in it yet, and its place may be saved. */
  #reopen() {
    this.#cancelSmooth();
    this.#interacted = false;
    this.#press = null;
    this.#keep = null;
    this.#setReserved(0);
    this.#setMode("reading");
    this.#restoreTop = this.options.restoreScrollTop ?? null;
    this.#open();
  }

  #anchorTurn(row: Row) {
    this.#cancelSmooth();
    this.#press = null;
    this.#restoreTop = null;
    this.#setMode("anchored");
    this.#anchor = { element: row.element, offset: this.#anchorOffset() };
  }

  #anchorOffset() {
    return this.options.scrollPreviousItemPeek;
  }

  /** Holds the anchored turn near the top; hands over to following once its reply fills the view. */
  #layoutAnchored(viewport: HTMLElement) {
    const anchor = this.#anchor;

    if (anchor === null || !anchor.element.isConnected) {
      this.#setMode(this.options.autoScroll ? "following" : "reading");
      this.#setReserved(0);
      this.layout();

      return;
    }

    const target = Math.max(
      0,
      contentTop(anchor.element, viewport) - anchor.offset
    );

    const before = this.#reserved;

    const room = roomFor(target, {
      clientHeight: viewport.clientHeight,
      contentHeight: viewport.scrollHeight - before,
    });

    // Resize the room before moving: the new position may not fit until it has.
    this.#setReserved(room);
    this.#write(target);

    if (before > 0 && room === 0) {
      if (this.options.autoScroll) {
        this.#setMode("following");
        this.#write(endScrollTop(viewport, 0));
      } else {
        this.#setMode("reading");
        this.#captureKeep();
      }
    }
  }

  /** Holds a restored position; follows from it when it was the end. */
  #layoutRestoring(viewport: HTMLElement) {
    const target = this.#restoreTop;

    if (target === null) {
      this.#setMode("reading");
      this.#captureKeep();

      return;
    }

    this.#write(target);

    const reached = Math.abs(clampScrollTop(viewport) - target) < 1;

    if (reached && this.options.autoScroll && this.#distance() <= END_SLACK) {
      this.#restoreTop = null;
      this.#setMode("following");
    }
  }

  #startRestore(top: number) {
    this.#restoreTop = top;

    if (this.#viewport !== null && this.#known.size > 0) {
      this.#setMode("restoring");
      this.layout();
    }
  }

  /** Room reserved for a turn the reader left drains as they scroll past the content's end. */
  #drainReserved(viewport: HTMLElement) {
    if (this.#reserved === 0) {
      return;
    }

    const contentHeight = viewport.scrollHeight - this.#reserved;
    const shown = clampScrollTop(viewport) + viewport.clientHeight;

    this.#setReserved(
      Math.min(this.#reserved, Math.max(0, shown - contentHeight))
    );
  }

  /** Keeps a held element's top where it was on screen. */
  #hold(held: Held) {
    const viewport = this.#viewport;

    if (viewport === null || !held.element.isConnected) {
      return;
    }

    const offset =
      held.element.getBoundingClientRect().top -
      viewport.getBoundingClientRect().top;

    const moved = offset - held.offset;

    if (Math.abs(moved) >= POSITION_EPSILON) {
      this.#write(viewport.scrollTop + moved);
    }
  }

  /** Remembers the first row on screen, which layout changes keep in place while reading. */
  #captureKeep() {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    const { top } = viewport.getBoundingClientRect();

    if (this.#orderDirty) {
      this.#flushRows();
    }

    const row =
      this.#ordered.find(
        (candidate) => candidate.element.getBoundingClientRect().bottom > top
      ) ?? this.#ordered.at(-1);

    this.#keep =
      row === undefined
        ? null
        : {
            element: row.element,
            offset: row.element.getBoundingClientRect().top - top,
          };
  }

  #distance() {
    return this.#viewport === null
      ? 0
      : distanceFromEnd(this.#viewport, this.#reserved);
  }

  #setReserved(height: number) {
    const next = Math.max(0, Math.ceil(height));

    if (next === this.#reserved) {
      return;
    }

    this.#reserved = next;

    if (this.#spacer !== null) {
      this.#spacer.style.height = `${String(next)}px`;
      this.#spacer.hidden = next === 0;
    }
  }

  #setMode(mode: MessageScrollerMode) {
    if (mode === this.#mode) {
      return;
    }

    const wasFollowing = this.#mode === "following";
    this.#mode = mode;

    if (mode !== "anchored") {
      this.#anchor = null;
    }

    if (mode !== "restoring") {
      this.#restoreTop = null;
    }

    this.#writeAttributes();

    if (wasFollowing !== (mode === "following")) {
      this.options.onFollowingChange?.(mode === "following");
    }
  }

  /** Writes a scroll position, unless it is already there: every write stops WebKit's fling. */
  #write(top: number) {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    const target = Math.min(Math.max(top, 0), maxScrollTop(viewport));

    if (Math.abs(viewport.scrollTop - target) < POSITION_EPSILON) {
      return;
    }

    this.#expectedTop = target;
    viewport.scrollTop = target;
    this.#lastTop = clampScrollTop(viewport);
  }

  // Smooth jumps

  #smoothly(options: MessageScrollerScrollOptions | undefined) {
    const view = this.#viewport?.ownerDocument.defaultView;

    return (
      options?.behavior === "smooth" &&
      this.#viewport?.ownerDocument.hidden !== true &&
      !prefersReducedMotion(view)
    );
  }

  #startSmooth(top: number, toEnd: boolean) {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    this.#cancelSmooth();
    this.#smooth = {
      timer: setTimeout(() => {
        this.#finishSmooth();
      }, SMOOTH_SCROLL_TIMEOUT_MS),
      toEnd,
    };
    this.#writeAttributes();
    viewport.scrollTo({ behavior: "smooth", top });
  }

  #finishSmooth() {
    const smooth = this.#smooth;

    if (smooth === null) {
      return;
    }

    clearTimeout(smooth.timer);
    this.#smooth = null;
    this.#writeAttributes();

    // A reply can grow during the glide; a view that follows catches up with it.
    if (smooth.toEnd && this.#mode === "following") {
      this.layout();
    } else {
      this.#captureKeep();
      this.#publish();
    }
  }

  #cancelSmooth() {
    if (this.#smooth === null) {
      return;
    }

    clearTimeout(this.#smooth.timer);
    this.#smooth = null;
    this.#writeAttributes();
  }

  // Input

  #listen(viewport: HTMLElement) {
    const listening = new AbortController();
    const { signal } = listening;
    const document = viewport.ownerDocument;

    this.#listening = listening;

    // oxlint-disable-next-line github/prefer-observers -- the scroll position itself is what the scroller reads; no observer reports it.
    viewport.addEventListener("scroll", this.#onScroll, {
      signal,
    });
    viewport.addEventListener("scrollend", this.#onScrollEnd, {
      signal,
    });
    viewport.addEventListener("wheel", this.#onWheel, {
      passive: true,
      signal,
    });
    viewport.addEventListener("touchstart", this.#onTouchStart, {
      passive: true,
      signal,
    });
    viewport.addEventListener("touchmove", this.#onTouchMove, {
      passive: true,
      signal,
    });
    // On the document, so a widget in a row that handles the key (a menu, a listbox) marks it first.
    document.addEventListener("keydown", this.#onKeyDown, { signal });
    viewport.addEventListener("pointerdown", this.#onPointerDown, {
      signal,
    });
    viewport.addEventListener("click", this.#onClick, { signal });
    viewport.addEventListener("focusin", this.#stampGesture, { signal });
    document.addEventListener("pointerup", this.#onPointerUp, {
      signal,
    });
    document.addEventListener("pointercancel", this.#onPointerUp, {
      signal,
    });

    const { ResizeObserver: Observer } = globalThis;

    if (Observer === undefined) {
      return;
    }

    // Rows are observed one by one and the room below them is not, so resizing the room
    // inside a notification never feeds back into one.
    this.#resizes = new Observer(() => {
      this.#layoutUntil = now() + LAYOUT_WINDOW_MS;
      this.layout();
    });
    this.#resizes.observe(viewport);

    for (const row of this.#rows.values()) {
      this.#resizes.observe(row.element);
    }
  }

  readonly #stampGesture = () => {
    this.#gestureUntil = now() + GESTURE_WINDOW_MS;
    this.#interacted = true;
    // A jump to a row that hasn't rendered yet would move the reader after they took over.
    this.#pendingJump = null;
  };

  /** The reader moves toward the start: stop following, anchoring or restoring. */
  #leave() {
    this.#cancelSmooth();

    if (this.#mode !== "reading") {
      this.#setMode("reading");
    }

    this.#captureKeep();
    this.#publish();
  }

  readonly #onWheel = (event: WheelEvent) => {
    this.#stampGesture();

    const viewport = this.#viewport;

    if (viewport === null || event.deltaY === 0) {
      return;
    }

    const upward = event.deltaY < 0 && scrollsUp(event.target, viewport);

    if (upward || this.#mode === "restoring") {
      this.#leave();
    }
  };

  readonly #onTouchStart = (event: TouchEvent) => {
    this.#stampGesture();
    this.#touchY = event.touches[0]?.clientY ?? null;
  };

  readonly #onTouchMove = (event: TouchEvent) => {
    this.#stampGesture();

    const viewport = this.#viewport;
    const y = event.touches[0]?.clientY;

    if (viewport === null || y === undefined) {
      return;
    }

    const previous = this.#touchY;
    this.#touchY = y;

    // A finger moving down drags the content down, toward the start.
    const upward =
      previous !== null && y > previous && scrollsUp(event.target, viewport);

    if (upward || this.#mode === "restoring") {
      this.#leave();
    }
  };

  readonly #onKeyDown = (event: KeyboardEvent) => {
    const inside =
      event.target instanceof Node &&
      this.#viewport?.contains(event.target) === true;

    if (!inside || event.defaultPrevented || isEditable(event.target)) {
      return;
    }

    const direction = keyDirection(event.key, event.shiftKey);

    if (direction === null) {
      return;
    }

    this.#stampGesture();

    if (direction === "up" || this.#mode === "restoring") {
      this.#leave();
    }
  };

  readonly #onPointerDown = (event: PointerEvent) => {
    this.#stampGesture();

    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    if (this.#mode === "restoring") {
      this.#leave();
    }

    // A press on the viewport itself is on its scrollbar.
    if (event.target === viewport) {
      this.#scrollbarHeld = true;

      return;
    }

    if (event.target instanceof HTMLElement) {
      this.#press = {
        element: event.target,
        offset:
          event.target.getBoundingClientRect().top -
          viewport.getBoundingClientRect().top,
      };
    }
  };

  /**
   * A disclosure the reader opens or closes keeps its trigger where it is, so the change shows
   * below it: a view that follows would otherwise carry the trigger away as the content grows.
   * The click lands after the press is released, before the disclosure renders its new state.
   */
  readonly #onClick = (event: MouseEvent) => {
    const trigger =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>(DISCLOSURE_SELECTOR)
        : null;

    if (trigger !== null) {
      this.keep(trigger);
    }
  };

  readonly #onPointerUp = () => {
    this.#scrollbarHeld = false;

    const press = this.#press;

    if (press === null) {
      return;
    }

    this.#press = null;

    const selection = this.#viewport?.ownerDocument.getSelection();

    const selected =
      selection !== null &&
      selection !== undefined &&
      !selection.isCollapsed &&
      this.#viewport?.contains(selection.anchorNode) === true;

    // Text the reader selected stays where it is; a plain click lets the view catch up.
    if (selected && this.#mode !== "reading") {
      this.#setMode("reading");
      this.#keep = press;
      this.#publish();
    } else if (this.#mode === "following") {
      this.layout();
    }
  };

  readonly #onScroll = () => {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    const top = clampScrollTop(viewport);
    const moved = top - this.#lastTop;
    this.#lastTop = top;

    if (this.#isOwnWrite(top)) {
      this.#publish();

      return;
    }

    const readers = this.#attribute();

    if (this.#smooth !== null) {
      if (readers && moved < -POSITION_EPSILON) {
        this.#leave();
      } else {
        this.#publish();
      }

      return;
    }

    if (!this.#scrollReleases(readers, moved)) {
      return;
    }

    this.#drainReserved(viewport);

    // Moving down into the end zone follows again.
    if (
      readers &&
      moved > POSITION_EPSILON &&
      this.options.autoScroll &&
      this.#distance() <= this.options.scrollEndThreshold
    ) {
      this.#setReserved(0);
      this.#setMode("following");
      this.#write(endScrollTop(viewport, 0));
    } else {
      this.#captureKeep();
    }

    this.#publish();
  };

  /** Whether the scroll at `top` is the event of this controller's own write. */
  #isOwnWrite(top: number) {
    const expected = this.#expectedTop;
    this.#expectedTop = null;

    return expected !== null && Math.abs(top - expected) < 1;
  }

  /**
   * Whether a scroll is the reader's: right after their input, or while they drag the scrollbar.
   * Momentum keeps sending scroll events after the input, so each one extends the window.
   */
  #attribute() {
    const time = now();
    const readers = time < this.#gestureUntil || this.#scrollbarHeld;

    if (readers) {
      this.#gestureUntil = time + GESTURE_WINDOW_MS;
    }

    return readers;
  }

  /**
   * Applies a scroll to a mode that holds the view. Returns whether the view is the reader's
   * from here, to place as reading.
   */
  #scrollReleases(readers: boolean, moved: number) {
    if (this.#mode === "reading") {
      return true;
    }

    if (this.#mode === "restoring") {
      if (readers) {
        this.#setMode("reading");
      } else {
        this.#publish();
      }

      return readers;
    }

    if (moved < -POSITION_EPSILON) {
      // Content shrank and the browser clamped the position to the new end, before any resize
      // notification; or content changed and moved it. Either way, put the view back.
      const clamped =
        this.#distance() <= END_SLACK || now() < this.#layoutUntil;

      if (!readers && clamped) {
        this.layout();
      } else {
        this.#leave();
      }

      return false;
    }

    if (readers && this.#mode === "anchored") {
      this.#setMode("reading");

      return true;
    }

    this.#publish();

    return false;
  }

  readonly #onScrollEnd = () => {
    this.#finishSmooth();
  };

  // State

  #writeAttributes() {
    for (const element of [this.#root, this.#viewport]) {
      if (element === null) {
        continue;
      }

      element.toggleAttribute("data-following", this.#mode === "following");
      element.toggleAttribute("data-anchored", this.#mode === "anchored");
      element.toggleAttribute("data-autoscrolling", this.#smooth !== null);
    }
  }

  #publish() {
    const viewport = this.#viewport;

    if (viewport === null) {
      return;
    }

    const isFollowing = this.#mode === "following";

    this.state.set({
      anchored: this.#mode === "anchored",
      end:
        !isFollowing &&
        distanceFromEnd(viewport, this.#reserved) >
          this.options.scrollEndThreshold,
      following: isFollowing,
      start: clampScrollTop(viewport) > END_SLACK,
    });

    if (this.visibility.observed) {
      this.visibility.set(this.#measureVisibility(viewport));
    }
  }

  #measureVisibility(viewport: HTMLElement): MessageScrollerVisibility {
    if (this.#orderDirty) {
      this.#flushRows();
    }

    const { top, bottom } = viewport.getBoundingClientRect();
    const line = top + this.#anchorOffset() + 1;
    const visibleMessageIds: string[] = [];
    let currentAnchorId: string | null = null;

    for (const row of this.#ordered) {
      const rect = row.element.getBoundingClientRect();

      if (rect.bottom > top && rect.top < bottom) {
        visibleMessageIds.push(row.id);
      }

      if (row.anchor && rect.top <= line) {
        currentAnchorId = row.id;
      }
    }

    return { currentAnchorId, visibleMessageIds };
  }

  /** Recomputes the published state, for a hook that starts listening. */
  refresh = () => {
    this.#publish();
  };
}

export { MessageScrollerController };

export type { MessageScrollerOptions, MessageScrollerOptionsInput };
