import * as React from "react";
import type { ColorValue } from "react-native";
import {
  createAnimatedComponent,
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";
import {
  ClipPath,
  Defs,
  G,
  Mask,
  Path,
  Polygon,
  Rect,
  Svg,
} from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { withUniwind } from "uniwind";

import {
  CANVAS,
  CANVAS_PATH,
  HIDDEN,
  LAYERS,
  layerPoints,
  shadowPoints,
  slabPoints,
  TREADS,
} from "#lib/logo-loader-shapes";
import type { Layer } from "#lib/logo-loader-shapes";
import { cn } from "#lib/utils";

const AnimatedPolygon = createAnimatedComponent(Polygon);

const StyledSvg = withUniwind(Svg, {
  color: { fromClassName: "className", styleProperty: "color" },
  height: { fromClassName: "className", styleProperty: "height" },
  width: { fromClassName: "className", styleProperty: "width" },
});

interface LayerPolygonProps {
  clipPath?: string | undefined;
  fill: ColorValue;
  layer: Pick<Layer, "from" | "to"> & { isRise: boolean };
  progress: SharedValue<number>;
}

const LayerPolygon = ({
  clipPath,
  fill,
  layer,
  progress,
}: LayerPolygonProps) => {
  const { from, isRise, to } = layer;

  const animatedProps = useAnimatedProps(() => ({
    points: layerPoints({ from, to }, isRise, progress.value),
  }));

  return (
    <AnimatedPolygon
      animatedProps={animatedProps}
      clipPath={clipPath}
      fill={fill}
      points=""
    />
  );
};

interface FigureProps {
  fill: ColorValue;
  opacity?: number | undefined;
  progress: SharedValue<number>;
}

const Slab = ({ progress, ...props }: FigureProps) => {
  const animatedProps = useAnimatedProps(() => ({
    points: slabPoints(progress.value),
  }));

  return <AnimatedPolygon {...props} animatedProps={animatedProps} points="" />;
};

const Shadow = ({ progress, ...props }: FigureProps) => {
  const animatedProps = useAnimatedProps(() => ({
    points: shadowPoints(progress.value),
  }));

  return <AnimatedPolygon {...props} animatedProps={animatedProps} points="" />;
};

const lowerDuration = 300;
const holdDuration = 80;
const replayHoldDuration = 200;
const riseDuration = 1000;
const loopDuration = 1000;
const lowerEasing = Easing.bezier(0.1, 0, 0.35, 1);
const riseEasing = Easing.bezier(0.65, 0, 0.9, 1);

// Ends at the speed of the loop, so one flows into the other.
const riseIntoLoopEasing = Easing.bezier(0.7, 0, 0.833, 0.833);
const settleEasing = Easing.out(Easing.quad);

interface LogoLoaderHandle {
  /** Lowers the steps into the flat slab and raises them again. Ignored while loading. */
  replay: () => void;
}

interface LogoLoaderProps {
  /** Size and colour, such as `size-12 text-primary`. */
  className?: string | undefined;
  /** Milliseconds `loading` must last before it shows, so quick work never flashes. @default 0 */
  delay?: number | undefined;
  /** What screen readers call it. Without it the mark is decorative. */
  label?: string | undefined;
  /** Runs the loader. When it turns false, the mark finishes its step and rests as the logo. */
  loading?: boolean | undefined;
  /** Called once the mark has come to rest after loading. */
  onResolved?: (() => void) | undefined;
  ref?: React.Ref<LogoLoaderHandle> | undefined;
}

/** The Erbium mark, whose steps run like an escalator while something loads. */
const LogoLoader = ({
  className,
  delay = 0,
  label,
  loading = false,
  onResolved,
  ref,
}: LogoLoaderProps) => {
  const reducedMotion = useReducedMotion();

  // Mounted while loading, the mark starts from the flat slab and rises.
  const progress = useSharedValue(
    loading && delay <= 0 && !reducedMotion ? 0 : 1
  );

  // Whether loading has been true since the mark last came to rest.
  const isPending = React.useRef(false);
  const id = React.useId();
  const part = (name: string) => `logo-loader-${id}-${name}`;

  const clip = (hidden: Layer["hidden"]) =>
    hidden === undefined ? undefined : `url(#${part(hidden)})`;

  const notifyResolved = React.useEffectEvent(() => {
    onResolved?.();
  });

  const rest = React.useCallback(() => {
    isPending.current = false;
    // oxlint-disable-next-line react-hooks/rules-of-hooks -- `rest` runs only from the effect below and from the end of the animation it starts.
    notifyResolved();
    // oxlint-disable-next-line react/preserve-manual-memoization -- the callback is stable and reads only refs and an effect event.
  }, []);

  React.useEffect(() => {
    if (!loading) {
      if (!isPending.current) {
        return;
      }

      if (reducedMotion || progress.value === 1) {
        progress.value = 1;
        rest();

        return;
      }

      // Goes on to the next whole step, which is the logo, and slows down on the way.
      const from = progress.value;
      const next = from < 1 ? 1 : Math.ceil(from);
      const target = next - from < 0.15 && from >= 1 ? next + 1 : next;

      progress.value = withTiming(
        target,
        {
          // Twice the time it would take at full speed, as it starts fast and ends still.
          duration: Math.max(250, 2 * (target - from) * loopDuration),
          easing: settleEasing,
        },
        (finished) => {
          "worklet";

          if (finished === true) {
            progress.value = 1;
            scheduleOnRN(rest);
          }
        }
      );

      return;
    }

    isPending.current = true;

    if (reducedMotion) {
      progress.value = 1;

      return;
    }

    const loop = () => {
      "worklet";

      // From the logo to the logo, one step on.
      progress.value = 1;
      progress.value = withRepeat(
        withTiming(2, { duration: loopDuration, easing: Easing.linear }),
        -1
      );
    };

    const timer = setTimeout(() => {
      const rise = withTiming(
        1,
        { duration: riseDuration, easing: riseIntoLoopEasing },
        (finished) => {
          "worklet";

          if (finished === true) {
            loop();
          }
        }
      );

      progress.value =
        progress.value > 0
          ? withSequence(
              withTiming(0, { duration: lowerDuration, easing: lowerEasing }),
              withDelay(holdDuration, rise)
            )
          : rise;
    }, delay);

    return () => {
      clearTimeout(timer);
    };
  }, [delay, loading, progress, reducedMotion, rest]);

  React.useEffect(
    () => () => {
      cancelAnimation(progress);
    },
    [progress]
  );

  React.useImperativeHandle(
    ref,
    () => ({
      replay: () => {
        if (reducedMotion || isPending.current || progress.value !== 1) {
          return;
        }

        progress.value = withSequence(
          withTiming(0, { duration: lowerDuration, easing: lowerEasing }),
          withDelay(
            replayHoldDuration,
            withTiming(1, { duration: riseDuration, easing: riseEasing })
          )
        );
      },
    }),
    [progress, reducedMotion]
  );

  const isLabelled = label !== undefined;

  return (
    <StyledSvg
      accessibilityElementsHidden={!isLabelled}
      accessible={isLabelled}
      aria-busy={loading}
      aria-label={label}
      className={cn("size-8 shrink-0 text-foreground", className)}
      fill="none"
      importantForAccessibility={isLabelled ? "yes" : "no-hide-descendants"}
      role={isLabelled ? "img" : undefined}
      viewBox="-4 -4 64 57"
    >
      <Defs>
        {Object.entries(HIDDEN).map(([name, region]) => (
          <ClipPath id={part(name)} key={name}>
            <Path clipRule="evenodd" d={`${CANVAS_PATH}M${region}Z`} />
          </ClipPath>
        ))}
        {/* Painted back to front: white is surface, black shows the background. */}
        <Mask id={part("visible")} maskUnits="userSpaceOnUse" {...CANVAS}>
          <Slab fill="white" progress={progress} />
          {LAYERS.map((layer) => (
            <LayerPolygon
              clipPath={clip(layer.hidden)}
              fill={layer.kind === "riser" ? "black" : "white"}
              key={layer.name}
              layer={layer}
              progress={progress}
            />
          ))}
        </Mask>
      </Defs>
      <G mask={`url(#${part("visible")})`}>
        <Rect fill="currentColor" {...CANVAS} />
        <Shadow fill="black" opacity={0.3} progress={progress} />
        {TREADS.map((layer) => (
          <LayerPolygon
            clipPath={clip(layer.hidden)}
            fill="currentColor"
            key={layer.name}
            layer={layer}
            progress={progress}
          />
        ))}
      </G>
    </StyledSvg>
  );
};

export { LogoLoader };

export type { LogoLoaderHandle, LogoLoaderProps };
