import * as React from "react";
import type { LayoutChangeEvent } from "react-native";

import { createPartContext } from "#internal/context";
import { MovingIndicator } from "#internal/moving-indicator";
import type { MovingIndicatorProps } from "#internal/moving-indicator";
import { isFunction, mergeProps, Part } from "#internal/part";
import type {
  PartElementProps,
  PressablePartProps,
  StateValues,
  ViewPartProps,
} from "#internal/part";
import type { Rect } from "#internal/position";

interface SegmentedControlState extends StateValues {
  /** Whether a segment is active. */
  active: boolean;
}

interface SegmentedControlItemState extends StateValues {
  active: boolean;
  disabled: boolean;
}

type SegmentedControlRootProps = ViewPartProps<SegmentedControlState>;

interface SegmentedControlItemProps extends Omit<
  PressablePartProps<SegmentedControlItemState>,
  "children" | "disabled" | "render"
> {
  /**
   * Marks the segment as the current one. By default it follows the element in `render`: a checked
   * radio or a pressed toggle.
   */
  active?: boolean | undefined;
  children?:
    | React.ReactNode
    | ((state: SegmentedControlItemState) => React.ReactNode);
  /** @default false */
  disabled?: boolean | undefined;
  /** The element that gives the segment its behavior, such as `<Radio.Root value="…" />`. */
  render?: React.ReactElement<PartElementProps> | undefined;
}

type SegmentedControlIndicatorProps =
  MovingIndicatorProps<SegmentedControlState>;

interface SegmentedControlContext {
  activeId: string | null;
  rects: Readonly<Record<string, Rect>>;
  setActiveId: React.Dispatch<React.SetStateAction<string | null>>;
  setRect: (id: string, rect: Rect) => void;
  state: SegmentedControlState;
  width: number;
}

const [Context, useSegmentedControl] =
  createPartContext<SegmentedControlContext>("SegmentedControl.Root");

/**
 * A row of segments. The element in `render` decides what the choice does: a `RadioGroup` for a
 * value, or a `ToggleGroup` for a mode that can be cleared.
 */
const Root = (props: SegmentedControlRootProps) => {
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [rects, setRects] = React.useState<Record<string, Rect>>({});
  const [width, setWidth] = React.useState(0);

  const context = React.useMemo(
    () => ({
      setRect: (id: string, rect: Rect) => {
        setRects((current) => ({ ...current, [id]: rect }));
      },
      state: { active: activeId !== null },
      activeId,
      rects,
      setActiveId,
      width,
    }),
    [activeId, rects, width]
  );

  return (
    <Context.Provider value={context}>
      <Part
        as="view"
        own={{
          onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
            setWidth(nativeEvent.layout.width);
          },
        }}
        props={props}
        state={context.state}
      />
    </Context.Provider>
  );
};

interface SegmentProps {
  active: boolean | undefined;
  /** What the behavior's own element was about to render with. */
  behavior: PartElementProps;
  className: SegmentedControlItemProps["className"];
  content: SegmentedControlItemProps["children"];
}

/** The touchable element, rendered inside the behavior so it can read whether that is on. */
const Segment = ({ active, behavior, className, content }: SegmentProps) => {
  const { setActiveId, setRect } = useSegmentedControl("SegmentedControl.Item");
  const id = React.useId();

  const isActive =
    active ??
    (behavior["data-checked"] === true || behavior["data-pressed"] === true);

  const state = { active: isActive, disabled: behavior.disabled === true };

  React.useLayoutEffect(() => {
    if (!isActive) {
      return;
    }

    setActiveId(id);

    return () => {
      // Another segment may have taken over already.
      setActiveId((current) => (current === id ? null : current));
    };
  }, [id, isActive, setActiveId]);

  return (
    <Part
      as="pressable"
      own={{
        onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
          setRect(id, nativeEvent.layout);
        },
      }}
      props={{
        ...behavior,
        children: isFunction(content) ? content(state) : content,
        className,
      }}
      state={state}
    />
  );
};

/** One segment. Without `render` it is a button; say which one is current with `active`. */
const Item = ({
  active,
  children,
  className,
  render,
  ...props
}: SegmentedControlItemProps) => {
  const renderSegment = (behavior: PartElementProps) => (
    <Segment
      active={active}
      behavior={behavior}
      className={className}
      content={children}
    />
  );

  if (render === undefined) {
    return renderSegment({
      "aria-selected": active,
      role: "button",
      ...props,
    });
  }

  // oxlint-disable-next-line react/no-clone-element -- `render={<Radio.Root />}` is the contract, as in the web's control.
  return React.cloneElement(render, {
    ...mergeProps(props, render.props),
    render: renderSegment,
  });
};

/** Where the active segment is in its row, or `null` before it was laid out. */
const useSegmentedControlIndicator = (): Rect | null => {
  const { activeId, rects } = useSegmentedControl("SegmentedControl.Indicator");

  return (activeId === null ? undefined : rects[activeId]) ?? null;
};

/** Marks the active segment. Place it first in the row, so the segments draw above it. */
const Indicator = (props: SegmentedControlIndicatorProps) => {
  const { state, width } = useSegmentedControl("SegmentedControl.Indicator");

  return (
    <MovingIndicator
      containerWidth={width}
      props={props}
      rect={useSegmentedControlIndicator()}
      state={state}
    />
  );
};

/** A few related options side by side, with a mark that follows the active one. */
const SegmentedControl = { Indicator, Item, Root };

export { SegmentedControl, useSegmentedControlIndicator };

export type {
  SegmentedControlIndicatorProps,
  SegmentedControlItemProps,
  SegmentedControlItemState,
  SegmentedControlRootProps,
  SegmentedControlState,
};
