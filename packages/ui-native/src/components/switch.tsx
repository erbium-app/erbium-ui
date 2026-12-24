import { useDirection } from "@erbium-ui/react-native/direction";
import { Switch as SwitchPrimitive } from "@erbium-ui/react-native/switch";
import type {
  SwitchRootProps,
  SwitchThumbProps as SwitchThumbPrimitiveProps,
} from "@erbium-ui/react-native/switch";
import * as React from "react";
import type { ViewProps } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { scoped } from "#components/text-scope";
import { hitSlopFor } from "#lib/hit-slop";
import { motion } from "#lib/motion";
import type { Styled } from "#lib/types";
import { cn } from "#lib/utils";

import { Box } from "./box";
import type { BoxProps } from "./box";

const sizes = {
  default: {
    className: "h-4.5 w-8",
    iconClassName: "size-2.25",
    // The track's width less the knob's and a pixel at each end.
    travel: 16,
    thumbClassName: "size-3.5",
  },
  sm: {
    className: "h-3.5 w-6",
    iconClassName: "size-1.75",
    thumbClassName: "size-2.5",
    travel: 12,
  },
};

type SwitchSize = keyof typeof sizes;

const SwitchContext = React.createContext<{
  checked: boolean;
  size: SwitchSize;
}>({
  checked: false,
  size: "default",
});

interface SwitchKnobProps extends ViewProps {
  checked: boolean;
  travel: number;
}

const SwitchKnob = ({ checked, style, travel, ...props }: SwitchKnobProps) => {
  const sign = useDirection() === "rtl" ? -1 : 1;
  const offset = useSharedValue(checked ? travel : 0);

  React.useEffect(() => {
    offset.value = withTiming(checked ? travel : 0, motion.slide);
  }, [checked, offset, travel]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value * sign }],
  }));

  return <Animated.View {...props} style={[style, animated]} />;
};

type SwitchThumbProps = Styled<SwitchThumbPrimitiveProps>;

/** The knob. An icon inside shows in both states. */
const SwitchThumb = ({ children, className, ...props }: SwitchThumbProps) => {
  const { size } = React.useContext(SwitchContext);
  const look = sizes[size];

  return (
    <SwitchPrimitive.Thumb
      render={(thumb, { checked }) => (
        <SwitchKnob {...thumb} checked={checked} travel={look.travel} />
      )}
      {...props}
      {...scoped(
        cn(
          "z-10 items-center justify-center rounded-full surface-knob text-muted-foreground",
          look.thumbClassName,
          className
        ),
        children,
        look.iconClassName
      )}
    />
  );
};

const iconClassName = "absolute inset-y-0 items-center justify-center";

/** An icon at the start of the track, shown while the switch is on. */
const SwitchStartIcon = ({ className, ...props }: BoxProps) => {
  const { checked, size } = React.useContext(SwitchContext);

  return checked ? (
    <Box
      aria-hidden
      iconClassName={sizes[size].iconClassName}
      {...props}
      className={cn(
        iconClassName,
        "inset-s-1 text-selection-foreground",
        className
      )}
    />
  ) : null;
};

/** An icon at the end of the track, shown while the switch is off. */
const SwitchEndIcon = ({ className, ...props }: BoxProps) => {
  const { checked, size } = React.useContext(SwitchContext);

  return checked ? null : (
    <Box
      aria-hidden
      iconClassName={sizes[size].iconClassName}
      {...props}
      className={cn(
        iconClassName,
        "inset-e-1 text-muted-foreground",
        className
      )}
    />
  );
};

interface SwitchProps extends Styled<SwitchRootProps> {
  size?: SwitchSize | undefined;
}

interface SwitchTrackProps {
  checked: boolean;
  children: React.ReactNode;
  size: SwitchSize;
}

const SwitchTrack = ({ checked, children, size }: SwitchTrackProps) => {
  const context = React.useMemo(() => ({ checked, size }), [checked, size]);

  return (
    <SwitchContext.Provider value={context}>{children}</SwitchContext.Provider>
  );
};

/** Turns one setting on or off at once. */
const Switch = ({
  checked: controlled,
  children,
  className,
  defaultChecked = false,
  onCheckedChange,
  size = "default",
  ...props
}: SwitchProps) => {
  const [own, setOwn] = React.useState(defaultChecked);
  const checked = controlled ?? own;

  return (
    <SwitchPrimitive.Root
      hitSlop={hitSlopFor(size === "sm" ? 14 : 18, true)}
      {...props}
      checked={checked}
      className={cn(
        "shrink-0 flex-row items-center rounded-full px-0.25 data-disabled:opacity-50",
        checked ? "surface-fill-selection" : "surface-control",
        sizes[size].className,
        className
      )}
      onCheckedChange={(next, details) => {
        onCheckedChange?.(next, details);

        if (!details.isCanceled) {
          setOwn(next);
        }
      }}
    >
      <SwitchTrack checked={checked} size={size}>
        {children ?? <SwitchThumb />}
      </SwitchTrack>
    </SwitchPrimitive.Root>
  );
};

export { Switch, SwitchEndIcon, SwitchStartIcon, SwitchThumb };

export type { SwitchProps, SwitchThumbProps };
