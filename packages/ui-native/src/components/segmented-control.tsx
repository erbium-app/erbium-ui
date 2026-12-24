import {
  SegmentedControl as SegmentedControlPrimitive,
  useSegmentedControlIndicator,
} from "@erbium-ui/react-native/segmented-control";
import type {
  SegmentedControlItemProps as SegmentedControlItemPrimitiveProps,
  SegmentedControlRootProps,
} from "@erbium-ui/react-native/segmented-control";

import { SlidingPill } from "#components/sliding-pill";
import { TextScope } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import { splitTextClasses } from "#lib/text-class";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

const Indicator = ({ className }: { className?: string | undefined }) => (
  <SegmentedControlPrimitive.Indicator>
    <SlidingPill className={className} rect={useSegmentedControlIndicator()} />
  </SegmentedControlPrimitive.Indicator>
);

interface SegmentedControlProps extends Styled<SegmentedControlRootProps> {
  /** Styles the pill under the active segment. */
  indicatorClassName?: string | undefined;
}

/**
 * Segments with a pill that slides to the active one. The element in `render` decides what the
 * choice does: a `RadioGroup` for a value, or a `ToggleGroup` for a mode that can be cleared, both
 * from `@erbium-ui/react-native`. Use Tabs when each segment shows a panel.
 */
const SegmentedControl = ({
  children,
  className,
  indicatorClassName,
  ...props
}: SegmentedControlProps) => (
  <SegmentedControlPrimitive.Root
    {...props}
    className={cn(
      "min-h-control flex-row items-stretch self-start rounded-lg surface-well p-0.75 data-invalid:outline-1 data-invalid:-outline-offset-1 data-invalid:outline-error data-disabled:opacity-50",
      className
    )}
  >
    <Indicator className={indicatorClassName} />
    {children}
  </SegmentedControlPrimitive.Root>
);

type SegmentedControlItemProps = Styled<SegmentedControlItemPrimitiveProps>;

/**
 * One segment. Pass its behavior to `render`: `<Radio.Root value="…" />` or `<Toggle value="…" />`.
 * It is as wide as its label; in a control with `w-full`, give each segment `flex-1`.
 */
const SegmentedControlItem = ({
  children,
  className = "",
  ...props
}: SegmentedControlItemProps) => {
  const own = splitTextClasses(className);

  return (
    <SegmentedControlPrimitive.Item
      hitSlop={hitSlopFor(28)}
      {...props}
      className={cn(
        "min-h-6.5 shrink flex-row items-center justify-center gap-tight rounded-md px-control-inset",
        own.view
      )}
    >
      {({ active }) => (
        <TextScope
          className={cn(
            "text-control-sm",
            active ? "text-foreground" : "text-muted-foreground",
            own.text
          )}
          iconClassName="size-control-icon"
        >
          {children}
        </TextScope>
      )}
    </SegmentedControlPrimitive.Item>
  );
};

export { SegmentedControl, SegmentedControlItem };

export type { SegmentedControlItemProps, SegmentedControlProps };
