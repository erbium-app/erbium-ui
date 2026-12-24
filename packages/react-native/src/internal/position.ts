/*
 * Where a popup goes. The clamping comes from `useRelativePosition` in rn-primitives (MIT, see
 * NOTICE.md). Changed: it flips to the opposite side instead of covering its anchor, takes logical
 * sides and alignment, and reports the room that is left.
 */

type Direction = "ltr" | "rtl";

type PhysicalSide = "top" | "bottom" | "left" | "right";

type Side = PhysicalSide | "inline-start" | "inline-end";

type Align = "start" | "center" | "end";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Size {
  width: number;
  height: number;
}

interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface PositionOptions {
  anchor: Rect;
  popup: Size;
  /** The area popups live in; anchors are measured from its top left corner. */
  viewport: Size;
  side: Side;
  align: Align;
  /** The gap between the anchor and the popup. */
  sideOffset: number;
  /** Moves the popup along the anchor, towards the end of the line. */
  alignOffset: number;
  /** Room to keep clear at the edges, such as the safe area. */
  padding: Insets;
  direction: Direction;
}

interface Position {
  x: number;
  y: number;
  /** The side it landed on. */
  side: PhysicalSide;
  availableWidth: number;
  availableHeight: number;
}

const opposite = {
  bottom: "top",
  left: "right",
  right: "left",
  top: "bottom",
} as const satisfies Record<PhysicalSide, PhysicalSide>;

const toPhysicalSide = (side: Side, direction: Direction): PhysicalSide => {
  if (side === "inline-start") {
    return direction === "rtl" ? "right" : "left";
  }

  if (side === "inline-end") {
    return direction === "rtl" ? "left" : "right";
  }

  return side;
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

const alignAlong = (
  start: number,
  length: number,
  popup: number,
  align: Align
) => {
  if (align === "start") {
    return start;
  }

  return align === "end"
    ? start + length - popup
    : start + (length - popup) / 2;
};

const mirrored = { center: "center", end: "start", start: "end" } as const;

const getPosition = ({
  align,
  alignOffset,
  anchor,
  direction,
  padding,
  popup,
  side,
  sideOffset,
  viewport,
}: PositionOptions): Position => {
  const room: Record<PhysicalSide, number> = {
    bottom:
      viewport.height -
      padding.bottom -
      (anchor.y + anchor.height) -
      sideOffset,
    left: anchor.x - padding.left - sideOffset,
    right:
      viewport.width - padding.right - (anchor.x + anchor.width) - sideOffset,
    top: anchor.y - padding.top - sideOffset,
  };

  const preferred = toPhysicalSide(side, direction);
  const isVertical = preferred === "top" || preferred === "bottom";
  const needed = isVertical ? popup.height : popup.width;
  const other = opposite[preferred];

  // Flip only when it helps: with too little room on both sides, the larger one wins.
  const placed =
    room[preferred] < needed && room[other] > room[preferred]
      ? other
      : preferred;

  const maxWidth = viewport.width - padding.left - padding.right;
  const maxHeight = viewport.height - padding.top - padding.bottom;
  const width = Math.min(popup.width, maxWidth);
  const height = Math.min(popup.height, maxHeight);
  const minX = padding.left;
  const maxX = Math.max(minX, viewport.width - padding.right - width);
  const minY = padding.top;
  const maxY = Math.max(minY, viewport.height - padding.bottom - height);

  if (isVertical) {
    const isRtl = direction === "rtl";

    const x =
      alignAlong(
        anchor.x,
        anchor.width,
        width,
        isRtl ? mirrored[align] : align
      ) + (isRtl ? -alignOffset : alignOffset);

    const y =
      placed === "bottom"
        ? anchor.y + anchor.height + sideOffset
        : anchor.y - sideOffset - height;

    return {
      availableHeight: clamp(room[placed], 0, maxHeight),
      availableWidth: maxWidth,
      side: placed,
      x: clamp(x, minX, maxX),
      y: clamp(y, minY, maxY),
    };
  }

  const x =
    placed === "right"
      ? anchor.x + anchor.width + sideOffset
      : anchor.x - sideOffset - width;

  return {
    availableHeight: maxHeight,
    availableWidth: maxWidth,
    side: placed,
    x: clamp(x, minX, maxX),
    y: clamp(
      alignAlong(anchor.y, anchor.height, height, align) + alignOffset,
      minY,
      maxY
    ),
  };
};

export { clamp, getPosition, toPhysicalSide };

export type {
  Align,
  Direction,
  Insets,
  PhysicalSide,
  Position,
  Rect,
  Side,
  Size,
};
