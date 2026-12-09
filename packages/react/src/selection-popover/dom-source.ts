import { useMemo } from "react";
import type { RefObject } from "react";

import { createSelectionAnchor } from "./core";
import type { SelectionRect } from "./core";
import { createSelectionStore, inactiveSnapshot } from "./source";
import type { SelectionSource } from "./source";

/** Marks an element as a block for panels anchored to the selection's block. */
const BLOCK_ATTRIBUTE = "data-selection-block";

interface DomSelectionSourceOptions {
  /**
   * The highlight name a held selection is painted with, for pages with more than one selection
   * popover. Style it with `::highlight(name)`.
   * @default "selection-popover"
   */
  highlight?: string;
}

const sameRange = (a: Range, b: Range) =>
  a.startContainer === b.startContainer &&
  a.startOffset === b.startOffset &&
  a.endContainer === b.endContainer &&
  a.endOffset === b.endOffset;

// jsdom and other DOM shims leave out layout methods on ranges.
const rangeRects = (range: Range): SelectionRect[] =>
  "getClientRects" in range ? [...range.getClientRects()] : [];

// The characters a range selects in a text node.
const selectedIn = (range: Range, node: Text) =>
  node.data.slice(
    node === range.startContainer ? range.startOffset : 0,
    node === range.endContainer ? range.endOffset : node.length
  );

/**
 * The range narrowed to the text it selects, or null when it selects none. A selection's ends can
 * sit between nodes rather than in text: a triple click selects a paragraph up to the start of the
 * next block, which can lie outside the container. Its ends are where its text starts and stops.
 */
const textOf = (range: Range): Range | null => {
  const root = range.commonAncestorContainer;

  const walker = (root.ownerDocument ?? document).createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT
  );

  let first: Text | null = null;
  let last: Text | null = null;

  // A text root is the walker's current node; otherwise the walk starts at its first text node.
  for (
    let node = root instanceof Text ? root : walker.nextNode();
    node instanceof Text && range.comparePoint(node, 0) <= 0;
    node = walker.nextNode()
  ) {
    if (range.intersectsNode(node) && selectedIn(range, node).trim() !== "") {
      first ??= node;
      last = node;
    }
  }

  if (first === null || last === null) {
    return null;
  }

  const text = range.cloneRange();

  text.setStart(first, first === range.startContainer ? range.startOffset : 0);
  text.setEnd(
    last,
    last === range.endContainer ? range.endOffset : last.length
  );

  return text;
};

// The text selected inside the container.
const readRange = (container: HTMLElement | null): Range | null => {
  const selection = container?.ownerDocument.getSelection() ?? null;

  if (
    container === null ||
    selection === null ||
    selection.rangeCount === 0 ||
    selection.isCollapsed
  ) {
    return null;
  }

  const text = textOf(selection.getRangeAt(0));

  return text !== null &&
    container.contains(text.startContainer) &&
    container.contains(text.endContainer)
    ? text
    : null;
};

// A text range ends in a text node, so the block is around its parent.
const blockOf = (range: Range, container: Element) => {
  const block = range.endContainer.parentElement?.closest(
    `[${BLOCK_ATTRIBUTE}]`
  );

  return block && container.contains(block) ? block : container;
};

// The CSS Custom Highlight registry, where the browser has one.
const highlightRegistry = () =>
  "CSS" in globalThis && "highlights" in CSS ? CSS.highlights : undefined;

const createDomSelectionSource = (
  container: RefObject<HTMLElement | null>,
  highlight: string
): SelectionSource => {
  const store = createSelectionStore();

  let range: Range | null = null;
  let dismissed: Range | null = null;
  let pointerDown = false;
  let held = false;

  const publishRange = (next: Range, element: Element) => {
    const current = store.getSnapshot();

    if (current.active && range !== null && sameRange(range, next)) {
      return;
    }

    range = next;

    store.publish({
      active: true,
      anchors: {
        selection: createSelectionAnchor(() => rangeRects(next), element),
        block: blockOf(next, element),
      },
    });
  };

  const evaluate = () => {
    if (held) {
      return;
    }

    const element = container.current;
    const next = readRange(element);

    if (element === null || next === null) {
      range = null;
      dismissed = null;
      store.publish(inactiveSnapshot);
    } else if (dismissed !== null && sameRange(dismissed, next)) {
      store.publish(inactiveSnapshot);
    } else if (pointerDown) {
      dismissed = null;
      range = next;
      store.publish(inactiveSnapshot);
    } else {
      dismissed = null;
      publishRange(next, element);
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    const target = event.target instanceof Node ? event.target : null;

    if (event.button === 0 && container.current?.contains(target) === true) {
      pointerDown = true;
      evaluate();
    }
  };

  const onPointerUp = () => {
    if (pointerDown) {
      pointerDown = false;
      evaluate();
    }
  };

  return {
    connect: () => {
      document.addEventListener("selectionchange", evaluate);
      document.addEventListener("pointerdown", onPointerDown, true);
      document.addEventListener("pointerup", onPointerUp);
      document.addEventListener("pointercancel", onPointerUp);
      evaluate();

      return () => {
        document.removeEventListener("selectionchange", evaluate);
        document.removeEventListener("pointerdown", onPointerDown, true);
        document.removeEventListener("pointerup", onPointerUp);
        document.removeEventListener("pointercancel", onPointerUp);
        highlightRegistry()?.delete(highlight);
      };
    },
    subscribe: store.subscribe,
    getSnapshot: store.getSnapshot,
    getElement: () => container.current,
    hold: () => {
      held = true;

      if (range !== null) {
        highlightRegistry()?.set(highlight, new Highlight(range));
      }
    },
    release: () => {
      held = false;
      highlightRegistry()?.delete(highlight);
      evaluate();
    },
    restore: () => {
      const selection = container.current?.ownerDocument.getSelection();

      if (range !== null && selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    },
    dismiss: () => {
      dismissed = range;
      store.publish(inactiveSnapshot);
    },
  };
};

/**
 * Follows the page's text selection inside `container`, such as a chat transcript or a document.
 * The selection counts once the pointer is released and while it holds text. Mark blocks with
 * `data-selection-block` to anchor panels to them; otherwise panels anchor to the container. A
 * held selection is painted as the CSS highlight `selection-popover`.
 */
const useDomSelectionSource = (
  container: RefObject<HTMLElement | null>,
  { highlight = "selection-popover" }: DomSelectionSourceOptions = {}
): SelectionSource =>
  useMemo(
    () => createDomSelectionSource(container, highlight),
    [container, highlight]
  );

export { useDomSelectionSource };

export type { DomSelectionSourceOptions };
