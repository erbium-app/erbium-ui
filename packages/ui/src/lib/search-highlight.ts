import { NOOP } from "@base-ui/utils/empty";

import { findWords } from "./search-match";

/*
 * Marks matching text with the CSS Custom Highlight API, which paints ranges and leaves the DOM
 * alone. So a row keeps the label it was given, whatever elements are in it, and React never
 * meets a node it did not render. `::highlight(search-match)` in base.css holds the look. A
 * browser without the API filters just the same, unmarked.
 */

const highlightName = "search-match";

// Text that isn't searched: shortcuts, decoration, and whatever opts out.
const ignoredSelector = 'kbd, [aria-hidden="true"], [data-search-ignore]';

// One highlight for the page, which every search on it adds its ranges to.
const sharedHighlight = () => {
  if (!("CSS" in globalThis) || !("highlights" in CSS)) {
    return null;
  }

  const current = CSS.highlights.get(highlightName);

  if (current) {
    return current;
  }

  const created = new Highlight();
  CSS.highlights.set(highlightName, created);

  return created;
};

/** The ranges of each word in the text of the elements that match `selector`. */
const rangesIn = (
  container: Element,
  words: readonly string[],
  selector: string
) => {
  const ranges: Range[] = [];
  const texts = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);

  for (let node = texts.nextNode(); node; node = texts.nextNode()) {
    const parent = node.parentElement;

    if (!parent?.closest(selector) || parent.closest(ignoredSelector)) {
      continue;
    }

    for (const { end, start } of findWords(node.textContent ?? "", words)) {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, end);
      ranges.push(range);
    }
  }

  return ranges;
};

/**
 * Highlights the words in every element inside `container` that matches `selector`, and keeps up
 * as rows come, go and change. Returns how to stop.
 */
const highlightWords = (
  container: Element,
  words: readonly string[],
  selector: string
) => {
  const highlight = sharedHighlight();

  if (!highlight || words.length === 0) {
    return NOOP;
  }

  let ranges: Range[] = [];

  const clear = () => {
    for (const range of ranges) {
      highlight.delete(range);
    }
  };

  const mark = () => {
    clear();
    ranges = rangesIn(container, words, selector);

    for (const range of ranges) {
      highlight.add(range);
    }
  };

  mark();

  // Delivered before the paint, so a row never shows without its marks.
  const changes = new MutationObserver(mark);
  changes.observe(container, {
    // A sidebar row says it matched only once its label is known.
    attributeFilter: ["data-search-match"],
    characterData: true,
    childList: true,
    subtree: true,
  });

  return () => {
    changes.disconnect();
    clear();
  };
};

export { highlightWords };
