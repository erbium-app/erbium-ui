import { prefersReducedMotion } from "#reduced-motion/core";

const length = (value: string, size = 0) =>
  (Number(value.replace(/(?:px|%)$/u, "")) || 0) *
  (value.endsWith("%") ? size / 100 : 1);

/**
 * The element that scrolls `element`: its nearest ancestor with overflowing content, or the page.
 * An ancestor that could scroll but has nothing to does not count, because `overflow-x: auto` alone
 * also makes the computed `overflow-y` `auto`.
 */
export const getScrollViewport = (element: HTMLElement): Element => {
  const { body, documentElement, scrollingElement } = element.ownerDocument;
  let parent = element.parentElement;

  while (parent && parent !== body && parent !== documentElement) {
    if (
      parent.scrollHeight > parent.clientHeight &&
      /auto|overlay|scroll/u.test(getComputedStyle(parent).overflowY)
    ) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return scrollingElement ?? documentElement;
};

const isPage = (viewport: Element) =>
  viewport === viewport.ownerDocument.scrollingElement ||
  viewport === viewport.ownerDocument.documentElement;

export const getScrollGeometry = (viewport: Element) => {
  const height = viewport.clientHeight;
  const padding = length(getComputedStyle(viewport).scrollPaddingTop, height);

  return {
    /** From the reading line to the bottom of the viewport. */
    extent: height - padding,
    max: Math.max(0, viewport.scrollHeight - height),
    position: viewport.scrollTop,
    readingLine:
      (isPage(viewport)
        ? 0
        : viewport.getBoundingClientRect().top + viewport.clientTop) + padding,
  };
};

export const getElementOffset = (element: HTMLElement, readingLine: number) =>
  element.getBoundingClientRect().top -
  readingLine -
  length(getComputedStyle(element).scrollMarginTop);

/**
 * Scrolls only the element's own viewport and lets the reader's input take over immediately.
 * Returns a function that stops it.
 */
export const scrollToElement = (
  element: HTMLElement,
  instant: boolean
): (() => void) => {
  const window = element.ownerDocument.defaultView;
  const viewport = getScrollViewport(element);
  const { max, position, readingLine } = getScrollGeometry(viewport);

  const destination = Math.min(
    max,
    Math.max(0, position + getElementOffset(element, readingLine))
  );

  const scroll = (top: number) => {
    viewport.scrollTo({ behavior: "instant", top });
  };

  const controller = new AbortController();
  let frame = 0;

  const cancel = () => {
    window?.cancelAnimationFrame(frame);
    controller.abort();
  };

  if (!window || instant || prefersReducedMotion(window)) {
    scroll(destination);

    return cancel;
  }

  const { signal } = controller;
  window.addEventListener("wheel", cancel, { passive: true, signal });
  window.addEventListener("touchstart", cancel, { passive: true, signal });
  window.addEventListener("pointerdown", cancel, { signal });
  window.addEventListener("keydown", cancel, { signal });

  const start = window.performance.now();

  const animate = (now: number) => {
    const progress = Math.min(1, (now - start) / 200);
    scroll(position + (destination - position) * (1 - (1 - progress) ** 3));

    if (progress === 1) {
      cancel();
    } else {
      frame = window.requestAnimationFrame(animate);
    }
  };

  frame = window.requestAnimationFrame(animate);

  return cancel;
};
