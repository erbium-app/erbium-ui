import * as React from "react";

import { useDirection } from "#direction/index";

import { Part } from "./part";
import type { StateValues, ViewPartProps } from "./part";
import type { Rect } from "./position";

type MovingIndicatorProps<TState> = Omit<ViewPartProps<TState>, "children"> & {
  children?: React.ReactNode | ((rect: Rect) => React.ReactNode);
};

interface MovingIndicatorOptions<TState extends StateValues> {
  /** The width of the row around it, which right-to-left layouts are measured from. */
  containerWidth: number;
  props: MovingIndicatorProps<TState>;
  /** The item to cover, or `null` before layout. */
  rect: Rect | null;
  state: TState;
}

/** Covers one item of a row, such as the open tab. */
const MovingIndicator = <TState extends StateValues>({
  containerWidth,
  props: { children, ...props },
  rect,
  state,
}: MovingIndicatorOptions<TState>) => {
  const direction = useDirection();

  if (rect === null) {
    return null;
  }

  return (
    <Part
      as="view"
      own={{
        pointerEvents: "none",
        style: {
          height: rect.height,
          position: "absolute",
          /*
           * Layout is reported from the left edge, but apps may swap `left` and `right` in
           * right-to-left text. The start edge and a translation mean the same either way.
           */
          start: 0,
          top: 0,
          transform: [
            {
              translateX:
                direction === "rtl"
                  ? rect.x + rect.width - containerWidth
                  : rect.x,
            },
            { translateY: rect.y },
          ],
          width: rect.width,
        },
      }}
      props={{
        ...props,
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- children are content or a function of the rect.
        children: typeof children === "function" ? children(rect) : children,
      }}
      state={state}
    />
  );
};

export { MovingIndicator };

export type { MovingIndicatorProps };
