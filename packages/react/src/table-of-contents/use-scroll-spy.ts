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
    const orderedIds = ids.split(",").map((id) => decodeURIComponent(id));

    const update = () => {
      frame = 0;

      const { max, position, readingLine } = getScrollGeometry(
        scrollRoot,
        document
      );

      const headings = orderedIds.flatMap((id) => {
        const target = resolveHeading(id, document, contentRoot);

        return target && target.getClientRects().length > 0
          ? [{ id, offset: getHeadingOffset(target, readingLine) }]
          : [];
      });

      const next = getActiveHeading(headings, max > 2 && position >= max - 2);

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

    // Intersection alone misses fast jumps past a heading and the end of the article.
    // oxlint-disable-next-line github/prefer-observers
    scroller.addEventListener("scroll", schedule);
    window.addEventListener("hashchange", schedule);
    schedule();

    return () => {
      mutation.disconnect();
      resize?.disconnect();
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("hashchange", schedule);
      window.cancelAnimationFrame(frame);
    };
  }, [contentRoot, enabled, ids, scrollRoot]);
};
