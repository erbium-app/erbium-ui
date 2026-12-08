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

const holdsText = (selection: Selection) =>
  selection.rangeCount > 0 &&
  !selection.isCollapsed &&
  selection.toString().trim() !== "";

const isInside = (selection: Selection, container: Element) =>
  container.contains(selection.anchorNode) &&
  container.contains(selection.focusNode);

// The selection inside the container, when it holds text.
const readRange = (container: HTMLElement | null): Range | null => {
  const selection = container?.ownerDocument.getSelection() ?? null;

  if (
    container === null ||
    selection === null ||
    !holdsText(selection) ||
    !isInside(selection, container)
  ) {
    return null;
  }

  return selection.getRangeAt(0).cloneRange();
};

const blockOf = (range: Range, container: Element) => {
  const end =
    range.endContainer instanceof Element
      ? range.endContainer
      : range.endContainer.parentElement;

  const block = end?.closest(`[${BLOCK_ATTRIBUTE}]`);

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
