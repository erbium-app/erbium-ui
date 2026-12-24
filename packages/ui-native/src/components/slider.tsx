import { Slider as SliderPrimitive } from "@erbium-ui/react-native/slider";
import type {
  SliderRootProps,
  SliderValue,
} from "@erbium-ui/react-native/slider";

import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

type SliderProps<TValue extends SliderValue = SliderValue> = Omit<
  Styled<SliderRootProps<TValue>>,
  "children"
>;

/** Picks a number by dragging, or a range when `value` or `defaultValue` is a list. */
const Slider = <TValue extends SliderValue = SliderValue>({
  className,
  orientation = "horizontal",
  ...props
}: SliderProps<TValue>) => {
  const value = props.value ?? props.defaultValue;
  const thumbs = Array.isArray(value) ? value.length : 1;
  const isVertical = orientation === "vertical";

  return (
    <SliderPrimitive.Root<TValue>
      {...props}
      className={cn(isVertical ? "h-full self-start" : "w-full", className)}
      orientation={orientation}
    >
      <SliderPrimitive.Control
        className={cn(
          "items-center justify-center data-disabled:opacity-50",
          // The whole height takes touches, not only the thin track.
          isVertical ? "h-full min-h-40 w-11 py-1.5" : "h-11 w-full px-1.5"
        )}
      >
        <SliderPrimitive.Track
          className={cn(
            "justify-center rounded-full bg-muted",
            isVertical ? "h-full w-track items-center" : "h-track w-full"
          )}
        >
          <SliderPrimitive.Indicator
            className={cn(
              "rounded-full bg-selection",
              isVertical ? "w-full" : "h-full"
            )}
          />
          {Array.from({ length: thumbs }, (_, index) => (
            <SliderPrimitive.Thumb
              className="size-4 rounded-full border border-ring bg-background"
              index={index}
              key={index}
            />
          ))}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
};

export { Slider };

export type { SliderProps };
