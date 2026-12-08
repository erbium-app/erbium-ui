/** A rectangle in viewport coordinates, the shape Floating UI measures. */
interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * A virtual element a positioner can anchor to. It measures on every call, so a tracking
 * positioner reads the selection's current place after a scroll or a layout change.
 */
interface SelectionAnchor {
  getBoundingClientRect: () => SelectionRect;
  getClientRects: () => SelectionRect[];
  /** The element whose scroll containers the positioner follows. */
  contextElement?: Element;
}

const toRect = (
  left: number,
  top: number,
  right: number,
  bottom: number
): SelectionRect => ({
  x: left,
  y: top,
  width: right - left,
  height: bottom - top,
  top,
  right,
  bottom,
  left,
});

/**
 * The smallest rectangle around the given ones. Empty rectangles, such as the ones a range reports
 * at line ends, are left out unless nothing else is there.
 */
const unionRects = (rects: readonly SelectionRect[]): SelectionRect => {
  const visible = rects.filter((rect) => rect.width > 0 || rect.height > 0);
  const measured = visible.length > 0 ? visible : rects.slice(0, 1);

  if (measured.length === 0) {
    return toRect(0, 0, 0, 0);
  }

  return toRect(
    Math.min(...measured.map((rect) => rect.left)),
    Math.min(...measured.map((rect) => rect.top)),
    Math.max(...measured.map((rect) => rect.right)),
    Math.max(...measured.map((rect) => rect.bottom))
  );
};

/** An anchor around the rectangles `measure` returns, measured again on every read. */
const createSelectionAnchor = (
  measure: () => readonly SelectionRect[],
  contextElement?: Element
): SelectionAnchor => ({
  getBoundingClientRect: () => unionRects(measure()),
  getClientRects: () => [...measure()],
  contextElement,
});

export { createSelectionAnchor, unionRects };

export type { SelectionAnchor, SelectionRect };
