import * as React from "react";

import { getActiveHeading } from "./core";
import { getHeadingOffset, getScrollGeometry, resolveHeading } from "./scroll";

export const useScrollSpy = ({
  contentRoot,
  enabled,
  ids,
  onChange,
  scrollRoot,
}: {
  contentRoot: HTMLElement | null;
  enabled: boolean;
  ids: string;
  onChange: (id: string | null) => void;
  scrollRoot: HTMLElement | null;
}) => {
  const report = React.useEffectEvent(onChange);

  React.useEffect((): (() => void) | undefined => {
    if (!enabled) {
      return undefined;
    }

    const document =
      contentRoot?.ownerDocument ??
      scrollRoot?.ownerDocument ??
      globalThis.document;

    const window = document.defaultView;

    if (!window) {
      return undefined;
    }

    let frame = 0;
    let last: string | null | undefined;
    // Whether the reader is at the scroll end, as of their last scroll. Content that grows or
    // settles under a reader who has not moved, such as a streaming reply, leaves it alone: its
    // end moves on every chunk, and reading it then would flip the active heading back and forth.
    let atEnd = false;
    let scrolled = true;
    const orderedIds = ids.split(",").map((id) => decodeURIComponent(id));

    const update = () => {
      frame = 0;

      const { extent, max, position, readingLine } = getScrollGeometry(
        scrollRoot,
        document
      );

      if (scrolled) {
        scrolled = false;
        atEnd = max > 2 && position >= max - 2;
      }

      const headings = orderedIds.flatMap((id) => {
        const target = resolveHeading(id, document, contentRoot);

        return target && target.getClientRects().length > 0
          ? [{ id, offset: getHeadingOffset(target, readingLine) }]
          : [];
      });

      const next = getActiveHeading(headings, atEnd, extent);

      if (last !== next) {
        last = next;
        report(next);
      }
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(update);
      }
    };

    const scroller = scrollRoot ?? window;
    const scope = contentRoot ?? scrollRoot ?? document.body;
    const mutation = new MutationObserver(schedule);
    mutation.observe(scope, {
      attributeFilter: ["id", "hidden"],
      characterData: true,
      childList: true,
      subtree: true,
    });

    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(schedule);

    resize?.observe(scope);

    if (scrollRoot && scrollRoot !== scope) {
      resize?.observe(scrollRoot);
    }

    if (!scrollRoot) {
      resize?.observe(document.documentElement);
    }

    const scrolledTo = () => {
      scrolled = true;
      schedule();
    };

    // Intersection alone misses fast jumps past a heading and the end of the article.
    // oxlint-disable-next-line github/prefer-observers
    scroller.addEventListener("scroll", scrolledTo);
    window.addEventListener("hashchange", scrolledTo);
    schedule();

    return () => {
      mutation.disconnect();
      resize?.disconnect();
      scroller.removeEventListener("scroll", scrolledTo);
      window.removeEventListener("hashchange", scrolledTo);
      window.cancelAnimationFrame(frame);
    };
  }, [contentRoot, enabled, ids, scrollRoot]);
};
