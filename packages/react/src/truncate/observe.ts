/*
 * One ResizeObserver for every truncated element on the page, so a sidebar of a hundred rows
 * costs one observer, not a hundred. A web font that finishes loading widens text while its box
 * stays the same, so it measures every element again too.
 */

const noCleanup = () => {
  // Nothing was observed.
};

const measurers = new Map<Element, () => void>();

let observer: ResizeObserver | null = null;

const measureAll = () => {
  for (const measure of measurers.values()) {
    measure();
  }
};

/**
 * Calls `onMeasure` whenever `element` resizes or a web font loads. Returns the way to stop.
 * Does nothing where the browser has no ResizeObserver, such as on a server.
 */
const observeTruncation = (element: Element, onMeasure: () => void) => {
  if (typeof ResizeObserver === "undefined") {
    return noCleanup;
  }

  if (observer === null) {
    observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        measurers.get(entry.target)?.();
      }
    });

    // Not every document has a font set, such as jsdom's.
    if ("fonts" in document) {
      document.fonts.addEventListener("loadingdone", measureAll);
    }
  }

  measurers.set(element, onMeasure);
  observer.observe(element);

  return () => {
    measurers.delete(element);
    observer?.unobserve(element);
  };
};

export { noCleanup, observeTruncation };
