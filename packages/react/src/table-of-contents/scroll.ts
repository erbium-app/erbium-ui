const length = (value: string, size = 0) =>
  (Number(value.replace(/(?:px|%)$/u, "")) || 0) *
  (value.endsWith("%") ? size / 100 : 1);

const getViewport = (root: HTMLElement | null, document: Document) =>
  root ?? document.scrollingElement ?? document.documentElement;

export const getScrollGeometry = (
  root: HTMLElement | null,
  document: Document
) => {
  const viewport = getViewport(root, document);
  const height = viewport.clientHeight;
  const padding = length(getComputedStyle(viewport).scrollPaddingTop, height);

  return {
    /** From the reading line to the bottom of the viewport. */
    extent: height - padding,
    max: Math.max(0, viewport.scrollHeight - height),
    position: viewport.scrollTop,
    readingLine:
      (root ? root.getBoundingClientRect().top + root.clientTop : 0) + padding,
    viewport,
  };
};

export const getHeadingOffset = (target: HTMLElement, readingLine: number) =>
  target.getBoundingClientRect().top -
  readingLine -
  length(getComputedStyle(target).scrollMarginTop);

export const resolveHeading = (
  id: string,
  document: Document,
  contentRoot: HTMLElement | null
) => {
  if (id === "") {
    return null;
  }

  return (contentRoot ?? document).querySelector<HTMLElement>(
    `#${CSS.escape(id)}`
  );
};

/** Scrolls only the chosen viewport and lets subsequent input take over immediately. */
const scrollToHeading = (
  target: HTMLElement,
  root: HTMLElement | null,
  instant: boolean
): (() => void) => {
  const window = target.ownerDocument.defaultView;

  const { max, position, readingLine, viewport } = getScrollGeometry(
    root,
    target.ownerDocument
  );

  const destination = Math.min(
    max,
    Math.max(0, position + getHeadingOffset(target, readingLine))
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

  if (
    !window ||
    instant ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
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

export const followHeading = (
  target: HTMLElement,
  root: HTMLElement | null,
  instant: boolean
) => {
  const window = target.ownerDocument.defaultView;
  const hash = `#${encodeURIComponent(target.id)}`;

  if (window && window.location.hash !== hash) {
    window.history.pushState(window.history.state, "", hash);
  }

  const hadTabIndex = target.hasAttribute("tabindex");

  if (!hadTabIndex) {
    target.tabIndex = -1;
  }

  target.focus({ preventScroll: true });

  if (!hadTabIndex) {
    target.removeAttribute("tabindex");
  }

  return scrollToHeading(target, root, instant);
};
