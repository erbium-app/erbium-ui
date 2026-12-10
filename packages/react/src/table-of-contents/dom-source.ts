import * as React from "react";

import { isSameEntries } from "./core";
import type { TableOfContentsEntry } from "./core";
import { scrollToElement } from "./scroll";
import { createEntriesStore } from "./source";
import type { TableOfContentsSource } from "./source";

interface DomSourceOptions {
  /**
   * What a jump does to the URL. `push` adds the entry's fragment as a history step, `replace`
   * swaps the current one, and `none` leaves the URL alone, as a chat or a preview should.
   * @default "push"
   */
  history?: "push" | "replace" | "none";
}

type HistoryMode = NonNullable<DomSourceOptions["history"]>;

const writeFragment = (window: Window, id: string, mode: HistoryMode) => {
  const fragment = `#${encodeURIComponent(id)}`;

  if (mode === "none" || window.location.hash === fragment) {
    return;
  }

  if (mode === "push") {
    window.history.pushState(window.history.state, "", fragment);
  } else {
    window.history.replaceState(window.history.state, "", fragment);
  }
};

/** Moves focus to the section, so a keyboard or screen reader continues from it. */
const focusSection = (element: HTMLElement) => {
  const hadTabIndex = element.hasAttribute("tabindex");

  if (!hadTabIndex) {
    element.tabIndex = -1;
  }

  element.focus({ preventScroll: true });

  if (!hadTabIndex) {
    element.removeAttribute("tabindex");
  }
};

/** Jumps to elements of the page. `stop` ends a scroll in progress. */
const createDomNavigation = (
  getElement: TableOfContentsSource["getElement"],
  history: HistoryMode
) => {
  let cancelScroll: (() => void) | null = null;

  const stop = () => {
    cancelScroll?.();
    cancelScroll = null;
  };

  const navigate: TableOfContentsSource["navigate"] = (id, { instant }) => {
    const element = getElement(id);
    const window = element?.ownerDocument.defaultView;

    if (!element || !window) {
      return;
    }

    stop();
    writeFragment(window, id, history);
    focusSection(element);
    cancelScroll = scrollToElement(element, instant);
  };

  return { navigate, stop };
};

const findById = (id: string) =>
  globalThis.document.querySelector<HTMLElement>(`#${CSS.escape(id)}`);

interface EntriesSourceOptions extends DomSourceOptions {
  /**
   * Finds an entry's element. Defaults to the element whose `id` is the entry's. Keep the function
   * stable between renders.
   */
  getElement?: TableOfContentsSource["getElement"];
}

/**
 * A source for entries the app already has, such as headings collected at build time or the
 * questions in a chat. They render on the server. The array may be new on every render; only
 * changed entries count as a change.
 */
const useEntriesSource = (
  entries: readonly TableOfContentsEntry[],
  { getElement = findById, history = "push" }: EntriesSourceOptions = {}
): TableOfContentsSource => {
  const [current, setCurrent] = React.useState(entries);

  if (!isSameEntries(current, entries)) {
    setCurrent(entries);
  }

  return React.useMemo(() => {
    const { navigate, stop } = createDomNavigation(getElement, history);

    return {
      ...createEntriesStore(() => stop, current),
      getElement,
      navigate,
    };
  }, [current, getElement, history]);
};

const HEADINGS = "h1, h2, h3, h4, h5, h6";

// Enough for a preview, and short enough that a long paragraph stops publishing as it streams.
const DESCRIPTION_LENGTH = 160;

/** The first paragraph between a heading and the next one. */
const describeHeading = (heading: HTMLElement): string | undefined => {
  let next = heading.nextElementSibling;
  let text = "";

  while (next && !text && !next.matches(HEADINGS)) {
    text = next.matches("p") ? next.textContent.trim() : "";
    next = next.nextElementSibling;
  }

  return text.slice(0, DESCRIPTION_LENGTH) || undefined;
};

const readHeadings = (content: HTMLElement, selector: string, prefix: string) =>
  [...content.querySelectorAll<HTMLElement>(selector)].flatMap(
    (heading, index): TableOfContentsEntry[] => {
      const title = heading.textContent.trim();

      if (!title) {
        return [];
      }

      heading.id ||= `${prefix}-heading-${index + 1}`;

      return [
        {
          depth: Number(heading.tagName.slice(1)) || undefined,
          description: describeHeading(heading),
          id: heading.id,
          title,
        },
      ];
    }
  );

type ContentTarget = HTMLElement | null | React.RefObject<HTMLElement | null>;

const resolveContent = (content: ContentTarget) =>
  content !== null && "current" in content ? content.current : content;

const createHeadingsSource = (
  content: ContentTarget,
  selector: string,
  prefix: string,
  history: HistoryMode
): TableOfContentsSource => {
  const getElement: TableOfContentsSource["getElement"] = (id) =>
    resolveContent(content)?.querySelector<HTMLElement>(`#${CSS.escape(id)}`) ??
    null;

  const { navigate, stop } = createDomNavigation(getElement, history);

  const store = createEntriesStore((publish) => {
    const root = resolveContent(content);
    const window = root?.ownerDocument.defaultView;

    if (!root || !window) {
      return stop;
    }

    let frame = 0;

    const collect = () => {
      frame = 0;
      publish(readHeadings(root, selector, prefix));
    };

    const observer = new MutationObserver(() => {
      frame ||= window.requestAnimationFrame(collect);
    });

    collect();
    observer.observe(root, {
      attributeFilter: ["id"],
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      stop();
    };
  });

  return { ...store, getElement, navigate };
};

interface HeadingsSourceOptions extends DomSourceOptions {
  /**
   * Which headings to list, as a selector.
   * @default "h1, h2, h3, h4, h5, h6"
   */
  selector?: string;
}

/**
 * A source that reads the headings inside `content` and follows them as they change, such as in a
 * reply that streams. Headings without an `id` get one from their position, so content must only
 * grow at its end; give headings their own IDs otherwise. Entries appear after hydration. Pass a
 * ref to content that mounts with the component, or the element itself when it mounts later.
 */
const useHeadingsSource = (
  content: ContentTarget,
  { history = "push", selector = HEADINGS }: HeadingsSourceOptions = {}
): TableOfContentsSource => {
  const prefix = React.useId();

  return React.useMemo(
    () => createHeadingsSource(content, selector, prefix, history),
    [content, history, prefix, selector]
  );
};

export { useEntriesSource, useHeadingsSource };

export type { EntriesSourceOptions, HeadingsSourceOptions };
