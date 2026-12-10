import * as React from "react";

import { getActiveEntry } from "./core";
import {
  getElementOffset,
  getScrollGeometry,
  getScrollViewport,
} from "./scroll";
import type { TableOfContentsSource } from "./source";

/** An entry the reader chose. It stays active until they scroll away from it. */
interface PinnedEntry {
  id: string;
  /** Whether the reader has used the pointer, wheel or keyboard since choosing it. */
  touched: boolean;
}

interface ScrollSpyOptions {
  activeId: string | null;
  onChange: (id: string | null) => void;
  pinned: React.RefObject<PinnedEntry | null>;
  source: TableOfContentsSource;
}

const measureEntries = (source: TableOfContentsSource) =>
  source.getSnapshot().flatMap(({ id }) => {
    const element = source.getElement(id);

    // A mounted but hidden entry is not part of what the reader sees.
    return element && element.getClientRects().length === 0
      ? []
      : [{ element, id }];
  });

/** Whether a scroll of `target` moves any entry, rather than something beside them. */
const movesEntries = (
  source: TableOfContentsSource,
  target: EventTarget | null
) =>
  target instanceof Node &&
  source.getSnapshot().some(({ id }) => target.contains(source.getElement(id)));

/** Reports the entry being read, as the reader scrolls and as the content changes. */
const useScrollSpy = ({
  activeId,
  onChange,
  pinned,
  source,
}: ScrollSpyOptions) => {
  const report = React.useEffectEvent(onChange);
  const isActive = React.useEffectEvent((id: string) => id === activeId);

  React.useEffect((): (() => void) | undefined => {
    const { document } = globalThis;
    const window = document.defaultView;

    if (!window) {
      return undefined;
    }

    let frame = 0;
    let last: string | null = null;
    // Whether `last` still describes what the root shows.
    let reported = false;
    let viewport: Element | null = null;
    // Whether the reader is at the scroll end, as of their last scroll. Content that grows or
    // settles under a reader who has not moved, such as a streaming reply, leaves it alone: its
    // end moves on every chunk, and reading it then would flip the active entry back and forth.
    let atEnd = false;
    let scrolled = true;

    // Follows the size of the viewport and of the content in it.
    const observeViewport = (next: Element) => {
      if (next === viewport) {
        return;
      }

      viewport = next;
      resize?.disconnect();
      resize?.observe(next);

      for (const child of next.children) {
        resize?.observe(child);
      }
    };

    const readActive = () => {
      const entries = measureEntries(source);
      const mounted = entries.find(({ element }) => element !== null)?.element;

      if (!mounted) {
        // Nothing to measure, such as between two rows of a virtualized list: keep the entry.
        return entries.find(({ id }) => isActive(id))?.id ?? null;
      }

      const scroller = getScrollViewport(mounted);
      observeViewport(scroller);

      const { extent, max, position, readingLine } =
        getScrollGeometry(scroller);

      if (scrolled) {
        scrolled = false;
        atEnd = max > 2 && position >= max - 2;
      }

      return getActiveEntry(
        entries.map(({ element, id }) => ({
          id,
          offset: element && getElementOffset(element, readingLine),
        })),
        atEnd,
        extent
      );
    };

    const update = () => {
      if (pinned.current) {
        const { id } = pinned.current;

        if (source.getSnapshot().some((entry) => entry.id === id)) {
          reported = false;

          return;
        }

        pinned.current = null;
      }

      const next = readActive();

      if (!reported || last !== next) {
        last = next;
        reported = true;
        report(next);
      }
    };

    const schedule = () => {
      frame ||= window.requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };

    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);

    const follow = () => {
      scrolled = true;
      schedule();
    };

    // Scroll events do not bubble, so capturing them finds whichever element scrolls the entries.
    const onScroll = ({ target }: Event) => {
      if (!movesEntries(source, target)) {
        return;
      }

      if (pinned.current?.touched === true) {
        pinned.current = null;
        reported = false;
      }

      follow();
    };

    const onInput = () => {
      if (pinned.current) {
        pinned.current.touched = true;
      }
    };

    const onHistory = () => {
      pinned.current = null;
      reported = false;
      follow();
    };

    const controller = new AbortController();
    const { signal } = controller;
    const capture = { capture: true, signal };

    // Observers alone miss fast jumps past an entry and the end of the content.
    // oxlint-disable-next-line github/prefer-observers
    document.addEventListener("scroll", onScroll, capture);
    document.addEventListener("wheel", onInput, {
      capture: true,
      passive: true,
      signal,
    });
    document.addEventListener("touchmove", onInput, {
      capture: true,
      passive: true,
      signal,
    });
    document.addEventListener("pointerdown", onInput, capture);
    document.addEventListener("keydown", onInput, capture);
    window.addEventListener("hashchange", onHistory, { signal });

    const mutation = new MutationObserver(schedule);
    mutation.observe(document.body, {
      attributeFilter: ["id", "hidden"],
      characterData: true,
      childList: true,
      subtree: true,
    });

    const unsubscribe = source.subscribe(schedule);
    schedule();

    return () => {
      unsubscribe();
      mutation.disconnect();
      resize?.disconnect();
      controller.abort();
      window.cancelAnimationFrame(frame);
    };
  }, [pinned, source]);
};

export { useScrollSpy };

export type { PinnedEntry };
