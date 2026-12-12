import { animate, useMotionValue } from "motion/react";
import type {
  AnimationPlaybackControls,
  MotionValue,
  ValueAnimationTransition,
} from "motion/react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useRef,
} from "react";
import type { Ref } from "react";

import { useReducedMotion } from "#hooks/use-reduced-motion";
import { skeletonIgnore } from "#lib/skeleton-hints";
import { cn } from "#lib/utils";

/*
 * The source animation, converted from its Lottie file. Every layer there is a
 * flat polygon, so each one is kept as its keyframes, projected into the logo's
 * 49×49 viewBox, and drawn in the source's order. Only the shadow is modelled:
 * the source's does not follow the steps.
 *
 * One number, `progress`, drives the whole animation:
 *   0      the flat slab.
 *   0 → 1  the rise (source frames 10–40): the slab parts into steps that lift
 *          and narrow into the logo.
 *   1 → 2  one escalator cycle (source frames 41–71): the steps travel one
 *          place up while the floor stays still. Every whole number is the logo.
 */

/** Flat `x, y` pairs. */
type Polygon = readonly number[];

const parse = (points: string): Polygon => points.split(" ").map(Number);

/** Floors and treads are the mark's surface; risers cut through to the background. */
type LayerKind = "floor" | "tread" | "riser";

interface Layer {
  name: string;
  kind: LayerKind;
  /** The polygon at each whole `progress`, or when it is the only one, throughout. */
  from: Polygon;
  to?: Polygon;
  /** Name of the region in `HIDDEN` where the layer is not drawn. */
  hidden?: keyof typeof HIDDEN;
}

// The source's inverted track mattes.
const HIDDEN = {
  // Beyond the logo's top edge, where steps leave during the rise…
  ceiling:
    "73.348 -26.669 -34.976 -26.669 -34.976 31.123 1.672 31.475 34.339 8.694 61.103 17.802 73.348 23.018",
  // …and during the loop.
  exit: "56.412 1.243 47.527 13.23 28.21 6.544 37.381 -6.209",
  // In front of the slot that new steps rise out of. The slot's back edge sits
  // 1.5 lower than in the source, so a step overlaps the landing without a seam.
  landing:
    "1.886 31.472 8.339 26.916 36.546 36.681 30.038 41.228 32.443 39.544 31.892 47.295 29.96 48.688 1.879 38.531",
  slot: "14.9 35.966 21.225 32.902 34.416 37.461 27.952 40.481",
} as const;

const SLAB = "27.784 13.318 1.817 31.45 29.967 41.223 56.09 22.991";

const RISE: readonly Layer[] = [
  {
    from: parse(
      "27.879 13.256 1.775 31.461 29.982 41.218 36.507 36.667 21.354 31.485 21.397 24.702 34.38 15.554"
    ),
    hidden: "ceiling",
    kind: "floor",
    name: "rise-floor",
  },
  {
    from: parse("14.84 29.264 21.367 24.713 43.034 32.083 36.507 36.667"),
    hidden: "ceiling",
    kind: "tread",
    name: "rise-tread-low",
    to: parse("21.366 24.62 27.892 20.069 40.919 24.53 34.393 29.114"),
  },
  {
    from: parse("21.333 24.685 27.859 20.134 49.561 27.531 43.034 32.083"),
    hidden: "ceiling",
    kind: "tread",
    name: "rise-tread-middle",
    to: parse("27.873 13.268 34.4 8.717 47.479 13.222 40.953 17.774"),
  },
  {
    from: parse("27.863 20.116 34.389 15.565 56.051 22.961 49.524 27.512"),
    hidden: "ceiling",
    kind: "tread",
    name: "rise-tread-high",
    to: parse("34.425 1.91 40.951 -2.641 53.993 1.807 47.466 6.358"),
  },
  {
    from: parse("14.908 29.305 14.908 29.301 36.48 36.667 36.477 36.664"),
    hidden: "ceiling",
    kind: "riser",
    name: "rise-riser-low",
    to: parse("21.34 24.621 21.34 31.451 34.392 35.966 34.392 29.127"),
  },
  {
    from: parse("21.351 24.718 21.353 24.721 43.015 32.095 43.019 32.094"),
    hidden: "ceiling",
    kind: "riser",
    name: "rise-riser-middle",
    to: parse("27.866 13.283 27.866 20.092 40.919 24.606 40.919 17.798"),
  },
  {
    from: parse("27.897 20.128 27.9 20.127 49.528 27.509 49.531 27.509"),
    hidden: "ceiling",
    kind: "riser",
    name: "rise-riser-high",
    to: parse("34.414 1.898 34.414 8.706 47.467 13.221 47.467 6.357"),
  },
];

// How far the steps travel in one escalator cycle.
const TRAVEL = [6.523, -11.339] as const;

const travel = (points: string) => {
  const from = parse(points);

  return {
    from,
    to: from.map((value, index) => value + TRAVEL[index % 2 === 0 ? 0 : 1]),
  };
};

const LOOP: readonly Layer[] = [
  {
    from: parse("28.018 19.984 21.335 24.606 21.358 31.478 27.88 26.928"),
    kind: "floor",
    name: "loop-patch",
  },
  {
    from: parse(
      "27.948 13.267 1.844 31.472 30.05 41.228 36.576 36.677 21.423 31.436 21.422 24.653 34.554 15.543"
    ),
    kind: "floor",
    name: "loop-floor",
  },
  {
    from: parse(
      "13.992 23 21.423 31.436 26.74 33.286 34.486 15.53 27.948 13.267"
    ),
    kind: "floor",
    name: "loop-ground",
  },
  {
    ...travel("41.001 17.782 47.527 13.23 34.474 8.715 27.948 13.267"),
    hidden: "exit",
    kind: "tread",
    name: "loop-tread-high",
  },
  {
    ...travel("27.948 13.267 27.949 20.075 41.001 24.59 41.001 17.782"),
    hidden: "exit",
    kind: "riser",
    name: "loop-riser-high",
  },
  {
    ...travel("21.422 24.626 27.949 20.075 41.001 24.59 34.474 29.142"),
    kind: "tread",
    name: "loop-tread-low",
  },
  {
    ...travel("21.422 24.626 21.423 31.435 34.475 35.949 34.475 29.141"),
    kind: "riser",
    name: "loop-riser-low",
  },
  {
    ...travel("14.899 35.966 21.426 31.415 34.478 35.929 27.952 40.481"),
    hidden: "slot",
    kind: "tread",
    name: "loop-tread-new",
  },
  {
    ...travel("14.899 35.966 14.9 42.774 27.952 47.289 27.952 40.48"),
    hidden: "landing",
    kind: "riser",
    name: "loop-riser-new",
  },
];

const LAYERS = [...RISE, ...LOOP];

const TREADS = LAYERS.filter(({ kind }) => kind === "tread");

/*
 * The shadow the steps cast on the floor, under one light. The floor is measured
 * in strips, as wide as one step is deep: `along` the steps (down-right on
 * screen) and `across` them (down-left).
 */
const CORNER = [27.948, 13.267] as const;
const ALONG = [6.528, 2.259] as const;
const ACROSS = [-6.528, 4.552] as const;

// Where the shadow of a point one step high falls, read from the logo's shadow.
const CAST = [-7.43, -8.436] as const;

// The landing starts this far across.
const LANDING = 3;

// How far along a shadow reaches per unit of height.
const REACH = 2;

/** A point on the floor, or where the shadow of one `height` above it falls. */
const floorPoint = (along: number, across: number, height = 0) =>
  [0, 1].map((axis) =>
    Number(
      (
        (CORNER[axis] ?? 0) +
        along * (ALONG[axis] ?? 0) +
        across * (ACROSS[axis] ?? 0) +
        height * (CAST[axis] ?? 0)
      ).toFixed(3)
    )
  );

/**
 * `points` of the outline around the shadows of all steps at `progress`. Their
 * outer edges are linear in `progress`, so they keep exactly the steps' pace.
 */
const castShadow = (progress: number) => {
  const outline: number[][] = [];

  if (progress < 1) {
    // The rise: steps grow in place while their left edge moves in by a strip.
    const edge = 1 + progress;

    for (const step of [0, 1, 2]) {
      const height = (LANDING - step) * progress;

      outline.push(
        floorPoint(edge, step, height),
        floorPoint(edge, step + 1, height)
      );
    }

    outline.push(floorPoint(edge, LANDING), floorPoint(edge, 0));

    return outline.flat().join(" ");
  }

  // The loop: steps move back one strip and up one unit per cycle.
  const phase = progress % 1;
  const edge = 2;

  for (const step of [0, 1, 2]) {
    const height = LANDING - step + phase;

    outline.push(
      floorPoint(edge, step - phase, height),
      floorPoint(edge, step + 1 - phase, height)
    );
  }

  // The new step comes up through the floor behind the landing, so its front is
  // cut off there. Its shadow has to start where that cut is seen to touch the
  // floor: at its tread until that clears the landing halfway, then at its riser.
  const contact = 1.5 + Math.abs(phase - 0.5);

  outline.push(
    floorPoint(edge, LANDING - phase, phase),
    floorPoint(contact, LANDING, phase - (edge - contact) / REACH),
    floorPoint(contact, LANDING),
    floorPoint(edge, LANDING),
    floorPoint(edge, -phase)
  );

  return outline.flat().join(" ");
};

const tween = ({ from, to = from }: Layer, amount: number) =>
  from
    .map((value, index) =>
      Number((value + ((to[index] ?? value) - value) * amount).toFixed(3))
    )
    .join(" ");

/** The `points` of every polygon on screen at `progress`, by layer name. */
const scene = (progress: number) => {
  // One shape, so no seams show before the steps part.
  if (progress <= 0) {
    return new Map([["slab", SLAB]]);
  }

  const layers = progress < 1 ? RISE : LOOP;

  const points = new Map(
    layers.map((layer) => [
      layer.name,
      tween(layer, progress < 1 ? progress : progress % 1),
    ])
  );

  return points.set("shadow", castShadow(progress));
};

// Covers the mark and the flat slab's overhang.
const CANVAS = { height: 64, width: 72, x: -8, y: -8 };
const CANVAS_PATH = `M${CANVAS.x} ${CANVAS.y}h${CANVAS.width}v${CANVAS.height}h${-CANVAS.width}Z`;

/*
 * Timing. The source rises for 30 frames at 30fps and ends at the speed of its
 * linear 30-frame escalator cycle, so one flows into the other.
 */
const LOWER_SECONDS = 0.3;
const HOLD_SECONDS = 0.08;
const RISE_SECONDS = 1;
const LOOP_SECONDS = 1;
const LOWER_EASE = [0.1, 0, 0.35, 1] as const;
const RISE_INTO_LOOP_EASE = [0.7, 0, 0.833, 0.833] as const;

// A replay is watched rather than waited on, so the flat slab gets a beat to read.
const REPLAY_HOLD_SECONDS = 0.2;

// It also comes to rest on the logo, not in the loop.
const RISE_EASE = [0.65, 0, 0.9, 1] as const;
const SETTLE_EASE = [0.4, 0, 0.2, 1] as const;

// Resolving never stops on a sliver of a step: it finishes the next one instead.
const MIN_SETTLE_DISTANCE = 0.15;
const LOOP_SPEED = 1 / LOOP_SECONDS;

/**
 * A cubic that starts at the given relative slope and lands at rest, so a
 * moving escalator decelerates into the logo without a jump in speed.
 */
const settleFrom = (slope: number) => (time: number) =>
  slope * (time ** 3 - 2 * time ** 2 + time) + 3 * time ** 2 - 2 * time ** 3;

type Phase = "rest" | "replay" | "start" | "loop" | "resolve";

interface LogoLoaderHandle {
  /** Lowers the steps into the flat slab and raises them again. Ignored while loading. */
  replay: () => void;
}

interface LogoLoaderProps {
  /** Accessible name. Without it the mark is decorative and hidden from assistive technology. */
  label?: string;
  className?: string;
  /**
   * Runs the loader: the start sequence, then the escalator loop until it turns
   * false, when the mark finishes its step and resolves into the logo.
   */
  loading?: boolean;
  /** Milliseconds `loading` must stay true before the animation starts, so quick work never flashes. */
  delay?: number;
  /** Called once the mark has come to rest after loading. */
  onResolved?: () => void;
  ref?: Ref<LogoLoaderHandle>;
}

interface ControllerHooks {
  isLoading: () => boolean;
  onResolved: () => void;
}

/**
 * Drives `progress` through the start, loop, resolve and replay sequences.
 * Each sequence chains its animations through `onComplete`; starting another
 * animation stops the current one, which also cancels the rest of its chain.
 */
const createController = (
  progress: MotionValue<number>,
  hooks: ControllerHooks
) => {
  let phase: Phase = "rest";
  let playback: AnimationPlaybackControls | undefined;

  const run = (
    target: number | number[],
    transition: ValueAnimationTransition<number>,
    then?: () => void
  ) => {
    playback?.stop();
    playback = animate(progress, target, { ...transition, onComplete: then });
  };

  const loop = () => {
    const from = progress.get();

    phase = "loop";
    run([from, from + 1], {
      duration: LOOP_SECONDS,
      ease: "linear",
      repeat: Number.POSITIVE_INFINITY,
    });
  };

  const rise = (into: "loop" | "rest", delay = 0) => {
    const remaining = 1 - progress.get();

    if (into === "loop") {
      run(
        1,
        {
          delay,
          duration: RISE_SECONDS * Math.max(remaining, 0.25),
          ease: RISE_INTO_LOOP_EASE,
        },
        loop
      );

      return;
    }

    run(1, { delay, duration: RISE_SECONDS, ease: RISE_EASE }, () => {
      phase = "rest";

      // Loading that began during a replay takes over from the logo.
      if (hooks.isLoading()) {
        start();
      }
    });
  };

  const start = () => {
    if (phase === "start" || phase === "loop") {
      return;
    }

    const from = progress.get();
    const resumed = phase === "resolve" && from >= 1;
    const lowering = progress.getVelocity() < 0;

    phase = "start";

    if (resumed) {
      // Loading came back while resolving: keep riding the escalator.
      loop();
    } else if (from >= 1) {
      progress.set(1);
      run(0, { duration: LOWER_SECONDS, ease: LOWER_EASE }, () => {
        rise("loop", HOLD_SECONDS);
      });
    } else if (lowering) {
      run(0, { duration: LOWER_SECONDS * from, ease: "easeOut" }, () => {
        rise("loop", HOLD_SECONDS);
      });
    } else {
      rise("loop");
    }
  };

  // Returns whether the mark is settling and will call `onResolved` when it stops.
  const resolve = () => {
    const from = progress.get();

    if (phase === "resolve") {
      return true;
    }

    if (phase === "replay" || (phase === "rest" && from === 1)) {
      return false;
    }

    const speed = phase === "loop" ? LOOP_SPEED : progress.getVelocity();
    let target = from < 1 ? 1 : Math.ceil(from);

    if (from >= 1 && target - from < MIN_SETTLE_DISTANCE) {
      target += 1;
    }

    const distance = target - from;

    const settled = () => {
      progress.set(1);
      phase = "rest";
      hooks.onResolved();
    };

    phase = "resolve";

    if (speed > 0.05) {
      // Leave at the current speed and slow to a stop on the logo.
      const duration = Math.min(Math.max((1.5 * distance) / speed, 0.25), 2);
      const slope = Math.min((speed * duration) / distance, 3);

      run(target, { duration, ease: settleFrom(slope) }, settled);
    } else {
      run(
        target,
        { duration: 0.3 + 0.6 * distance, ease: SETTLE_EASE },
        settled
      );
    }

    return true;
  };

  const replay = () => {
    if (phase !== "rest") {
      return;
    }

    phase = "replay";
    progress.set(1);
    run(0, { duration: LOWER_SECONDS, ease: LOWER_EASE }, () => {
      rise("rest", REPLAY_HOLD_SECONDS);
    });
  };

  // Abandons any sequence and leaves the value where it is, ready to resume.
  const stop = () => {
    playback?.stop();
    phase = "rest";
  };

  // A preference change can interrupt a rise, a replay, or a pending resolution.
  const finish = () => {
    const resolving = phase === "resolve";
    stop();
    progress.set(1);

    if (resolving && !hooks.isLoading()) {
      hooks.onResolved();
    }
  };

  return { finish, replay, resolve, start, stop };
};

type Controller = ReturnType<typeof createController>;

/**
 * The Erbium mark with a start, loop and resolve animation. Drive `loading`
 * with any pending flag: router navigation, query fetching or a mutation.
 */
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
  const initial = loading && delay <= 0 && !reducedMotion ? 0 : 1;
  const progress = useMotionValue(initial);
  const svgRef = useRef<SVGSVGElement>(null);
  const controllerRef = useRef<Controller | null>(null);
  // Whether `loading` has been true since the last resolve, so `onResolved` fires once per load.
  const pendingRef = useRef(loading);
  const id = useId().replaceAll(/[^\w-]/gu, "");
  const part = (name: string) => `logo-loader-${id}-${name}`;
  const points = scene(initial);
  const clip = (hidden: Layer["hidden"]) => hidden && `url(#${part(hidden)})`;
  const labelled = label !== undefined;

  const isLoading = useEffectEvent(() => loading);

  const notifyResolved = useEffectEvent(() => {
    onResolved?.();
  });

  useEffect(() => {
    const controller = createController(progress, {
      isLoading: () => isLoading(),
      onResolved: () => {
        notifyResolved();
      },
    });

    controllerRef.current = controller;

    return controller.stop;
  }, [progress]);

  // Draw straight to the DOM: animation frames never re-render React.
  useEffect(() => {
    const polygons =
      svgRef.current?.querySelectorAll<SVGPolygonElement>("[data-layer]") ?? [];

    const draw = (value: number) => {
      const next = scene(value);

      for (const polygon of polygons) {
        polygon.setAttribute(
          "points",
          next.get(polygon.dataset.layer ?? "") ?? ""
        );
      }
    };

    draw(progress.get());

    const unsubscribe = progress.on("change", draw);

    return () => {
      unsubscribe();
    };
  }, [progress]);

  useImperativeHandle(ref, () => ({
    replay: () => {
      if (!reducedMotion) {
        controllerRef.current?.replay();
      }
    },
  }));

  useEffect(() => {
    const controller = controllerRef.current;
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (reducedMotion) {
      controller?.finish();
    }

    if (loading) {
      pendingRef.current = true;

      if (controller && !reducedMotion) {
        timer = setTimeout(controller.start, delay);
      }
    } else if (pendingRef.current) {
      pendingRef.current = false;

      // A load that ended before the animation started, or under reduced motion, resolves at once.
      const settling =
        controller !== null && !reducedMotion && controller.resolve();

      if (!settling) {
        notifyResolved();
      }
    }

    return () => {
      clearTimeout(timer);
    };
  }, [delay, loading, reducedMotion]);

  return (
    <svg
      ref={svgRef}
      data-slot="logo-loader"
      {...skeletonIgnore}
      aria-busy={labelled ? loading : undefined}
      aria-hidden={labelled ? undefined : true}
      aria-label={label}
      className={cn("size-8 shrink-0", className)}
      fill="none"
      // The flat slab is wider than the mark and overhangs its box while it animates.
      overflow="visible"
      role={labelled ? "img" : undefined}
      viewBox="0 0 49 49"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {Object.entries(HIDDEN).map(([name, region]) => (
          <clipPath key={name} id={part(name)}>
            <path clipRule="evenodd" d={`${CANVAS_PATH}M${region}Z`} />
          </clipPath>
        ))}
        {/* Painted back to front: white is surface, black shows the background. */}
        <mask id={part("visible")} maskUnits="userSpaceOnUse" {...CANVAS}>
          <polygon
            className="fill-white"
            data-layer="slab"
            points={points.get("slab") ?? ""}
          />
          {LAYERS.map(({ hidden, kind, name }) => (
            <polygon
              key={name}
              className={kind === "riser" ? "fill-black" : "fill-white"}
              clipPath={clip(hidden)}
              data-layer={name}
              points={points.get(name) ?? ""}
            />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${part("visible")})`}>
        <rect className="fill-(--logo-body)" {...CANVAS} />
        <polygon
          className="fill-(--logo-shadow)"
          data-layer="shadow"
          points={points.get("shadow") ?? ""}
        />
        {TREADS.map(({ hidden, name }) => (
          <polygon
            key={name}
            className="fill-(--logo-body)"
            clipPath={clip(hidden)}
            data-layer={name}
            points={points.get(name) ?? ""}
          />
        ))}
      </g>
    </svg>
  );
};

export { LogoLoader };

export type { LogoLoaderHandle, LogoLoaderProps };
