import * as React from "react";
import type {
  AccessibilityActionEvent,
  GestureResponderEvent,
} from "react-native";

import { useDirection } from "#direction/index";
import { useFieldControl } from "#field/index";
import { toAccessibilityRange } from "#internal/accessibility-value";
import type { ChangeDetails } from "#internal/change-details";
import { createPartContext } from "#internal/context";
import type { ViewElement } from "#internal/elements";
import { Part } from "#internal/part";
import type { TextPartProps, ViewPartProps, StateValues } from "#internal/part";
import { measure } from "#internal/popup";
import type { Rect } from "#internal/position";
import { useControlledState } from "#internal/use-controlled-state";

import { moveThumb, nearestThumb, toFraction } from "./core";

type SliderValue = number | readonly number[];

/** `drag` for a touch on the track, `accessibility-action` for a screen reader's adjustment. */
type SliderChangeReason = "accessibility-action" | "drag" | "track-press";

type SliderChangeDetails = ChangeDetails<SliderChangeReason>;

interface SliderState extends StateValues {
  disabled: boolean;
  dragging: boolean;
  invalid: boolean;
  orientation: "horizontal" | "vertical";
}

interface SliderRootProps<
  TValue extends SliderValue,
> extends ViewPartProps<SliderState> {
  defaultValue?: TValue | undefined;
  /** @default false */
  disabled?: boolean | undefined;
  /** Options for the text of the value. */
  format?: Intl.NumberFormatOptions | undefined;
  /** @default false */
  invalid?: boolean | undefined;
  locale?: Intl.LocalesArgument | undefined;
  /** @default 100 */
  max?: number | undefined;
  /** @default 0 */
  min?: number | undefined;
  /** The least number of steps between two thumbs. @default 0 */
  minStepsBetweenValues?: number | undefined;
  /** Runs while the value changes. */
  onValueChange?:
    | ((value: TValue, details: SliderChangeDetails) => void)
    | undefined;
  /** Runs once the finger lifts, or after a screen reader's step. */
  onValueCommitted?: ((value: TValue) => void) | undefined;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical" | undefined;
  /** @default 1 */
  step?: number | undefined;
  /** One number, or one per thumb in rising order. */
  value?: TValue | undefined;
}

interface SliderContext {
  adjust: (index: number, direction: 1 | -1) => void;
  formatted: string[];
  fractions: number[];
  handlers: Record<string, unknown>;
  gap: number;
  trackRef: React.RefObject<ViewElement | null>;
  ref: React.RefObject<ViewElement | null>;
  label: string | null;
  max: number;
  min: number;
  setLabel: (label: string | null) => void;
  fieldProps: Record<string, unknown>;
  state: SliderState;
  values: readonly number[];
}

const [Context, useSlider] = createPartContext<SliderContext>("Slider.Root");

const toValues = (value: SliderValue): readonly number[] =>
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the public value is one number or a list.
  typeof value === "number" ? [value] : value;

/** Holds the value: one number, or a list for several thumbs. */
const Root = <TValue extends SliderValue = number>({
  defaultValue,
  disabled = false,
  format,
  invalid = false,
  locale,
  max = 100,
  min = 0,
  minStepsBetweenValues = 0,
  onValueChange,
  onValueCommitted,
  orientation = "horizontal",
  step = 1,
  value: valueProp,
  ...props
}: SliderRootProps<TValue>) => {
  const field = useFieldControl();
  const direction = useDirection();
  const ref = React.useRef<ViewElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [label, setLabel] = React.useState<string | null>(null);

  const [value, setValue] = useControlledState<SliderValue, SliderChangeReason>(
    {
      defaultValue: defaultValue ?? min,
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the next value always has the shape of the current one.
      onChange: (next, details) => onValueChange?.(next as TValue, details),
      value: valueProp,
    }
  );

  const values = toValues(value);
  const trackRef = React.useRef<ViewElement>(null);
  const gap = minStepsBetweenValues * step;

  // What a touch works from. Several moves can arrive before React renders the first.
  const drag = React.useRef<{
    index: number;
    rect: Rect;
    values: readonly number[];
  } | null>(null);

  const isDisabled = disabled || field.state.disabled;
  const isVertical = orientation === "vertical";

  const change = (
    from: readonly number[],
    index: number,
    target: number,
    reason: SliderChangeReason,
    event?: GestureResponderEvent
  ): readonly number[] => {
    const next = moveThumb(from, index, target, { gap, max, min, step });

    if (
      next.length === from.length &&
      next.every((number, position) => number === from[position])
    ) {
      return from;
    }

    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- as in `toValues`.
    const result = typeof value === "number" ? (next[0] ?? min) : next;

    return setValue(result, reason, event) ? next : from;
  };

  const commit = (next: readonly number[]) => {
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- as in `toValues`.
    const result = typeof value === "number" ? (next[0] ?? min) : next;
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- as in `onChange`.
    onValueCommitted?.(result as TValue);
  };

  const valueAt = ({ nativeEvent }: GestureResponderEvent, rect: Rect) => {
    const along = isVertical
      ? 1 - (nativeEvent.pageY - rect.y) / rect.height
      : (nativeEvent.pageX - rect.x) / rect.width;

    const fraction = !isVertical && direction === "rtl" ? 1 - along : along;

    return min + fraction * (max - min);
  };

  // A measurement may arrive after release or during the next gesture.
  const gesture = React.useRef(0);

  if (isDisabled && dragging) {
    setDragging(false);
  }

  React.useLayoutEffect(() => {
    if (isDisabled) {
      gesture.current += 1;
      drag.current = null;
    }
  }, [isDisabled]);

  const release = () => {
    gesture.current += 1;

    if (drag.current !== null) {
      commit(drag.current.values);
      drag.current = null;
    }

    setDragging(false);
  };

  const handlers = {
    onMoveShouldSetResponder: () => !isDisabled,
    onResponderGrant: (event: GestureResponderEvent) => {
      gesture.current += 1;
      const id = gesture.current;
      setDragging(true);

      measure(trackRef.current ?? ref.current, (rect) => {
        if (gesture.current !== id || rect.width <= 0 || rect.height <= 0) {
          return;
        }

        const target = valueAt(event, rect);
        const index = nearestThumb(values, target);

        drag.current = {
          index,
          rect,
          values: change(values, index, target, "track-press", event),
        };
      });
    },
    onResponderMove: (event: GestureResponderEvent) => {
      const { current } = drag;

      if (current !== null) {
        const target = valueAt(event, current.rect);
        current.values = change(
          current.values,
          current.index,
          target,
          "drag",
          event
        );
      }
    },
    onResponderRelease: release,
    onResponderTerminate: release,
    // A list around the slider must not take the touch over halfway.
    onResponderTerminationRequest: () => false,
    onStartShouldSetResponder: () => !isDisabled,
  };

  const formatter = new Intl.NumberFormat(locale, format);

  const context: SliderContext = {
    adjust: (index, sign) => {
      const current = values[index] ?? min;

      const next = change(
        values,
        index,
        current + sign * step,
        "accessibility-action"
      );

      if (next !== values) {
        commit(next);
      }
    },
    fieldProps: field.props,
    gap,
    trackRef,
    formatted: values.map((number) => formatter.format(number)),
    fractions: values.map((number) => toFraction(number, min, max)),
    state: {
      disabled: isDisabled,
      invalid: invalid || field.state.invalid,
      dragging,
      orientation,
    },
    handlers,
    label,
    max,
    min,
    ref,
    setLabel,
    values,
  };

  return (
    <Context.Provider value={context}>
      {/* oxlint-disable-next-line react/refs -- the state is plain values; the context also carries refs, which are not read here. */}
      <Part as="view" props={props} state={context.state} />
    </Context.Provider>
  );
};

type SliderLabelProps = TextPartProps<SliderState>;

/** The name of the slider. Screen readers read it with each thumb. */
const Label = (props: SliderLabelProps) => {
  const { setLabel, state } = useSlider("Slider.Label");
  const { children } = props;

  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- only plain text can name a thumb.
  const text = typeof children === "string" ? children : null;

  React.useLayoutEffect(() => {
    setLabel(text);

    return () => {
      setLabel(null);
    };
  }, [setLabel, text]);

  return <Part as="text" props={props} state={state} />;
};

type SliderValueProps = Omit<TextPartProps<SliderState>, "children"> & {
  /** Builds the text from the formatted values and the numbers. */
  children?:
    | ((formatted: string[], values: readonly number[]) => React.ReactNode)
    | null
    | undefined;
};

const Value = ({ children, ...props }: SliderValueProps) => {
  const { formatted, state, values } = useSlider("Slider.Value");

  return (
    <Part
      as="text"
      props={{
        ...props,
        children: children
          ? children(formatted, values)
          : formatted.join(" – "),
      }}
      state={state}
    />
  );
};

type SliderControlProps = ViewPartProps<SliderState>;

/** The area that takes touches. Make it taller than the track. */
const Control = (props: SliderControlProps) => {
  const { handlers, ref, state } = useSlider("Slider.Control");

  return (
    <Part
      as="view"
      own={{ collapsable: false, ...handlers }}
      ownRef={ref}
      props={props}
      state={state}
    />
  );
};

type SliderTrackProps = ViewPartProps<SliderState>;

const Track = (props: SliderTrackProps) => {
  const { state, trackRef } = useSlider("Slider.Track");

  return (
    <Part
      as="view"
      own={{ collapsable: false }}
      ownRef={trackRef}
      props={props}
      state={state}
    />
  );
};

type SliderIndicatorProps = ViewPartProps<SliderState>;

/** The filled part of the track: up to the thumb, or between the first and the last. */
const Indicator = (props: SliderIndicatorProps) => {
  const { fractions, state } = useSlider("Slider.Indicator");
  const start = fractions.length > 1 ? (fractions[0] ?? 0) : 0;
  const size = (fractions.at(-1) ?? 0) - start;

  return (
    <Part
      as="view"
      own={{
        style:
          state.orientation === "vertical"
            ? {
                bottom: `${start * 100}%`,
                height: `${size * 100}%`,
                position: "absolute",
              }
            : {
                position: "absolute",
                start: `${start * 100}%`,
                width: `${size * 100}%`,
              },
      }}
      props={props}
      state={state}
    />
  );
};

interface SliderThumbProps extends ViewPartProps<SliderState> {
  /** Which value the thumb shows, in a slider with several. @default 0 */
  index?: number | undefined;
}

/** The handle of one value, centred on it. Screen readers adjust it. */
const Thumb = ({ index = 0, ...props }: SliderThumbProps) => {
  const slider = useSlider("Slider.Thumb");
  const direction = useDirection();
  const { gap, max, min, state, values } = slider;
  const previous = values[index - 1];
  const next = values[index + 1];
  const position = `${(slider.fractions[index] ?? 0) * 100}%` as const;

  return (
    <Part
      as="view"
      own={{
        ...slider.fieldProps,
        ...(slider.label === null ? null : { "aria-label": slider.label }),
        "aria-disabled": state.disabled,
        accessibilityActions: [{ name: "increment" }, { name: "decrement" }],
        accessibilityValue: toAccessibilityRange(
          values[index] ?? min,
          previous === undefined ? min : previous + gap,
          next === undefined ? max : next - gap,
          slider.formatted[index] ?? ""
        ),
        accessible: true,
        onAccessibilityAction: ({ nativeEvent }: AccessibilityActionEvent) => {
          if (
            !state.disabled &&
            (nativeEvent.actionName === "increment" ||
              nativeEvent.actionName === "decrement")
          ) {
            slider.adjust(
              index,
              nativeEvent.actionName === "increment" ? 1 : -1
            );
          }
        },
        // Touches belong to the control, whichever thumb they land on.
        pointerEvents: "none",
        role: "slider",
        style:
          state.orientation === "vertical"
            ? {
                bottom: position,
                position: "absolute",
                transform: [{ translateY: "50%" }],
              }
            : {
                position: "absolute",
                start: position,
                // Back by half its own width, which a percentage of `translateX` refers to.
                transform: [
                  { translateX: direction === "rtl" ? "50%" : "-50%" },
                ],
              },
      }}
      props={props}
      state={state}
    />
  );
};

/** Picks a number, or a range, by dragging along a track. */
const Slider = { Control, Indicator, Label, Root, Thumb, Track, Value };

export { Slider };

export type {
  SliderChangeDetails,
  SliderControlProps,
  SliderIndicatorProps,
  SliderLabelProps,
  SliderRootProps,
  SliderState,
  SliderThumbProps,
  SliderTrackProps,
  SliderValue,
  SliderValueProps,
};
