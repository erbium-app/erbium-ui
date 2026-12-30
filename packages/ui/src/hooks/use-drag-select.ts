import { useTimeout } from "@base-ui/utils/useTimeout";
import { useEffect, useRef } from "react";
import type { MouseEvent, PointerEvent } from "react";

const INTERACTIVE =
  'a, button:not([data-slot="checkbox"]), input, select, textarea, [contenteditable]';

/** The items a drag spans, both ends included, and whether it selects or clears them. */
interface DragSelectRange {
  start: number;
  end: number;
  selected: boolean;
}

interface DragSelectOptions<TSelection> {
  /**
   * A selector for the part of an item a drag may start on, such as its checkbox. Left out, it
   * starts anywhere on the item. Once started, it follows the pointer over whole items.
   */
  handle?: string;
  /** Returns the index and selected state of the item under the pointer, or `null` when it is not selectable. */
  resolve: (
    target: Element,
    container: HTMLElement
  ) => { index: number; selected: boolean } | null;
  /** Reads the selection as a drag starts, for `selectRange` to build on. */
  getSelection: (container: HTMLElement) => TSelection;
  /**
   * Shows the drag: `initial`, with every selectable item of the range selected or cleared. The
   * range runs from where the drag started to the pointer, so an item the drag backs out of
   * returns to how it was.
   */
  selectRange: (
    range: DragSelectRange,
    initial: TSelection,
    container: HTMLElement
  ) => void;
}

const preventTextSelection = (event: Event) => {
  event.preventDefault();
};

/**
 * Press on an item and drag across its siblings to select or clear them in one gesture.
 * Spread the returned handlers on the element that contains the items.
 */
export const useDragSelect = <TSelection>({
  handle,
  resolve,
  getSelection,
  selectRange,
}: DragSelectOptions<TSelection>) => {
  const drag = useRef<{
    anchor: number;
    index: number;
    selected: boolean;
    initial: TSelection;
    controller: AbortController;
  } | null>(null);

  const suppressClick = useRef(false);
  const releaseClick = useTimeout();

  useEffect(() => () => drag.current?.controller.abort(), []);

  return {
    onClickCapture(event: MouseEvent<HTMLElement>) {
      if (suppressClick.current) {
        suppressClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
    onPointerDown(event: PointerEvent<HTMLElement>) {
      const { target } = event;

      if (
        event.button !== 0 ||
        event.pointerType === "touch" ||
        !(target instanceof Element)
      ) {
        return;
      }

      if (
        target.closest(INTERACTIVE) ||
        (handle !== undefined && target.closest(handle) === null)
      ) {
        return;
      }

      const item = resolve(target, event.currentTarget);

      if (!item) {
        return;
      }

      drag.current?.controller.abort();
      releaseClick.clear();
      suppressClick.current = false;
      const controller = new AbortController();
      const { signal } = controller;
      drag.current = {
        controller,
        anchor: item.index,
        index: item.index,
        initial: getSelection(event.currentTarget),
        selected: !item.selected,
      };

      const stop = () => {
        drag.current = null;
        controller.abort();
        // Swallow only the click dispatched immediately after pointerup.
        releaseClick.start(0, () => {
          suppressClick.current = false;
        });
      };

      window.addEventListener("pointerup", stop, { signal });
      window.addEventListener("pointercancel", stop, { signal });
      window.addEventListener("blur", stop, { signal });
      document.addEventListener("selectstart", preventTextSelection, {
        signal,
      });
    },
    onPointerOver(event: PointerEvent<HTMLElement>) {
      const { current } = drag;

      if (
        !current ||
        // `buttons` is a bit set whose lowest bit, the primary button, makes it odd.
        event.buttons % 2 === 0 ||
        !(event.target instanceof Element)
      ) {
        return;
      }

      const item = resolve(event.target, event.currentTarget);

      if (!item || item.index === current.index) {
        return;
      }

      // Let clicks that `selectRange` dispatches through.
      suppressClick.current = false;
      selectRange(
        {
          end: Math.max(current.anchor, item.index),
          selected: current.selected,
          start: Math.min(current.anchor, item.index),
        },
        current.initial,
        event.currentTarget
      );
      current.index = item.index;
      // The drag already toggled the item it started on; swallow the click released over it.
      suppressClick.current = true;
    },
  };
};

export type { DragSelectOptions, DragSelectRange };
