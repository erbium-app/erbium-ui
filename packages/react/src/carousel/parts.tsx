import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

import { createChangeDetails } from "../internal/change-details";
import type { ChangeDetails } from "../internal/change-details";
import { missingContext, visuallyHidden } from "../internal/dom";
import { useControlledState } from "../internal/use-controlled-state";
import {
  advanceAutoplayProgress,
  clampCarouselValue,
  getAutoplayTarget,
  getCarouselKeyAction,
  getCarouselTarget,
  getDefaultAnnouncement,
  getDefaultSlideLabel,
  isUserReason,
} from "./core";
import type {
  CarouselAlign,
  CarouselAutoplayChangeReason,
  CarouselChangeReason,
  CarouselDirection,
  CarouselOrientation,
} from "./core";
import { createCarouselEngine } from "./engine";
import type { CarouselEngine, CarouselEngineOptions } from "./engine";

type CarouselChangeDetails = ChangeDetails<CarouselChangeReason>;

type CarouselAutoplayChangeDetails =
  ChangeDetails<CarouselAutoplayChangeReason>;

// An interface has no implicit index signature, so this alias must stay a
// `type` to remain assignable to Base UI's `Record<string, unknown>` bounds.
// oxlint-disable-next-line typescript/consistent-type-definitions
type CarouselState = {
  /** Zero-based index of the selected position. */
  value: number;
  /** Number of positions. Lower than the slide count when several slides share a view. 0 until the engine starts. */
  count: number;
  canPrevious: boolean;
  canNext: boolean;
  orientation: CarouselOrientation;
  direction: CarouselDirection;
  /** True while a `Carousel.Autoplay` is advancing the slides. */
  playing: boolean;
  /** True while autoplay waits for the pointer or focus to leave, or the page to show again. */
  held: boolean;
};

interface CarouselActions {
  /** Moves to a position. Reports `imperative` as the reason unless told otherwise. */
  goTo: (index: number, reason?: CarouselChangeReason) => void;
  previous: (reason?: CarouselChangeReason) => void;
  next: (reason?: CarouselChangeReason) => void;
  /** Starts autoplay. Does nothing without a `Carousel.Autoplay`. */
  play: () => void;
  /** Stops autoplay. Does nothing without a `Carousel.Autoplay`. */
  pause: () => void;
}

/** What `useCarousel` returns. */
interface CarouselApi {
  state: CarouselState;
  actions: CarouselActions;
}

/** Autoplay progress on the current slide, from 0 to 1. It changes every frame without re-rendering. */
interface CarouselProgress {
  get: () => number;
  /** Calls `listener` with each new progress. Returns the function that stops listening. */
  subscribe: (listener: (progress: number) => void) => () => void;
}

interface ProgressStore extends CarouselProgress {
  set: (progress: number) => void;
}

interface AutoplayStatus {
  playing: boolean;
  held: boolean;
}

/** What the root asks of a mounted `Carousel.Autoplay`. */
interface AutoplayController {
  /** Someone moved the carousel. */
  navigated: (event: Event | undefined) => void;
  play: () => void;
  pause: () => void;
}

type ChangeEvent = Event | { nativeEvent: Event } | undefined;

/** Reports a move. Returns false when a callback canceled it. */
type Navigate = (
  target: number,
  reason: CarouselChangeReason,
  event?: ChangeEvent
) => boolean;

interface CarouselContextValue extends CarouselApi {
  navigate: Navigate;
  trackId: string;
  rootRef: React.RefObject<HTMLElement | null>;
  setViewport: (element: HTMLElement | null) => void;
  setTrack: (element: HTMLElement | null) => void;
  progress: ProgressStore;
  setAutoplayController: (controller: AutoplayController | null) => void;
  setAutoplayStatus: (status: AutoplayStatus | null) => void;
}

const CarouselContext = React.createContext<CarouselContextValue | null>(null);

const useCarouselContext = (part: string) =>
  React.use(CarouselContext) ?? missingContext(part, "<Carousel.Root>");

/** Reads the carousel's state and actions, for building custom controls. */
const useCarousel = (): CarouselApi => {
  const { state, actions } = useCarouselContext("useCarousel");

  return { actions, state };
};

/** Autoplay progress on the current slide. Subscribe to it; it never re-renders. */
const useCarouselProgress = (): CarouselProgress =>
  useCarouselContext("useCarouselProgress").progress;

const createProgressStore = (): ProgressStore => {
  let current = 1;
  const listeners = new Set<(progress: number) => void>();

  return {
    get: () => current,
    set: (next) => {
      if (next === current) {
        return;
      }

      current = next;

      for (const listener of listeners) {
        listener(next);
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/** Cleanup for effects that had nothing to set up. */
const noCleanup = () => {
  // Nothing was set up.
};

/** Hides a state key from the part's data attributes. */
const hidden = () => null;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const reducedMotionQuery = () =>
  // SAFETY: the DOM types say `matchMedia` always exists, but jsdom and some embedded browsers
  // lack it, so the result may be undefined.
  window.matchMedia?.(REDUCED_MOTION_QUERY) as MediaQueryList | undefined;

const prefersReducedMotion = () => reducedMotionQuery()?.matches === true;

const subscribeReducedMotion = (onChange: () => void) => {
  const query = reducedMotionQuery();

  if (!query) {
    return noCleanup;
  }

  query.addEventListener("change", onChange);

  return () => {
    query.removeEventListener("change", onChange);
  };
};

/** Whether the system asks for reduced motion. False on the server and while hydrating. */
const useReducedMotion = () =>
  React.useSyncExternalStore(
    subscribeReducedMotion,
    prefersReducedMotion,
    () => false
  );

/**
 * The reading direction: `dir` when given, otherwise the one the root inherits. It follows later
 * changes to any `dir` attribute on the page, such as a language switch.
 */
const useReadingDirection = (
  rootRef: React.RefObject<HTMLElement | null>,
  dir: CarouselDirection | undefined
): CarouselDirection => {
  const [inherited, setInherited] = React.useState<CarouselDirection>("ltr");

  React.useLayoutEffect(() => {
    const root = rootRef.current;

    if (dir !== undefined || !root) {
      return noCleanup;
    }

    const read = () => {
      setInherited(getComputedStyle(root).direction === "rtl" ? "rtl" : "ltr");
    };

    const observer = new MutationObserver(read);

    observer.observe(document.documentElement, {
      attributeFilter: ["dir"],
      attributes: true,
      subtree: true,
    });
    read();

    return () => {
      observer.disconnect();
    };
  }, [dir, rootRef]);

  return dir ?? inherited;
};

/**
 * Whether anyone can see the carousel move: its centre is on screen and not
 * covered by another layer, such as a lightbox or dialog over the page.
 */
const isCarouselVisible = (root: HTMLElement) => {
  if (!("elementFromPoint" in document)) {
    return true;
  }

  const rect = root.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;

  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
    return false;
  }

  const hit = document.elementFromPoint(x, y);

  return hit !== null && root.contains(hit);
};

const isEditableTarget = (target: EventTarget) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    /^(?:INPUT|SELECT|TEXTAREA)$/u.test(target.tagName));

// Engine

/**
 * Runs the engine on the viewport and track while both are mounted, starting at `value`, and
 * passes it new options without losing its place.
 */
const useCarouselEngine = (
  viewport: HTMLElement | null,
  track: HTMLElement | null,
  options: CarouselEngineOptions,
  value: number
) => {
  const [engine, setEngine] = React.useState<CarouselEngine | null>(null);

  // The options the engine runs with, so a new options object re-inits it once.
  const appliedRef = React.useRef(options);

  const create = React.useEffectEvent(
    (viewportElement: HTMLElement, trackElement: HTMLElement) => {
      appliedRef.current = options;

      return createCarouselEngine(
        viewportElement,
        trackElement,
        options,
        value
      );
    }
  );

  React.useEffect(() => {
    if (!viewport || !track) {
      return noCleanup;
    }

    const created = create(viewport, track);

    // oxlint-disable-next-line react/set-state-in-effect -- the engine is an external instance built from the committed DOM; this effect owns it and hands it to the parts.
    setEngine(created);

    return () => {
      created.destroy();
      setEngine(null);
    };
  }, [track, viewport]);

  // Before paint, so a direction read after mount never shows a frame laid out the other way.
  React.useLayoutEffect(() => {
    if (engine && appliedRef.current !== options) {
      appliedRef.current = options;
      engine.reInit(options);
    }
  }, [engine, options]);

  return engine;
};

interface EngineSnapshot {
  selected: number;
  count: number;
  canPrevious: boolean;
  canNext: boolean;
}

const readSnapshot = (engine: CarouselEngine): EngineSnapshot => ({
  canNext: engine.canNext(),
  canPrevious: engine.canPrevious(),
  count: engine.snapCount(),
  selected: engine.selected(),
});

const sameSnapshot = (a: EngineSnapshot, b: EngineSnapshot) =>
  a.selected === b.selected &&
  a.count === b.count &&
  a.canPrevious === b.canPrevious &&
  a.canNext === b.canNext;

/**
 * Mirrors the engine's position into state, names the slides that have no name, and marks the
 * slides in view.
 */
const useEngineSnapshot = (
  engine: CarouselEngine | null,
  initialValue: number,
  getSlideLabel: (index: number, count: number) => string
) => {
  const [snapshot, setSnapshot] = React.useState<EngineSnapshot>(() => ({
    canNext: false,
    canPrevious: false,
    count: 0,
    selected: initialValue,
  }));

  const labeledRef = React.useRef(new WeakSet<HTMLElement>());

  const labelSlides = React.useEffectEvent((slides: readonly HTMLElement[]) => {
    for (const [index, slide] of slides.entries()) {
      // Keep a label the consumer wrote; replace only the ones written here.
      if (!slide.hasAttribute("aria-label") || labeledRef.current.has(slide)) {
        slide.setAttribute("aria-label", getSlideLabel(index, slides.length));
        labeledRef.current.add(slide);
      }
    }
  });

  React.useEffect(() => {
    if (!engine) {
      return noCleanup;
    }

    const read = () => {
      const next = readSnapshot(engine);

      setSnapshot((previous) =>
        sameSnapshot(previous, next) ? previous : next
      );
    };

    const markSlidesInView = () => {
      const inView = new Set(engine.slidesInView());

      for (const [index, slide] of engine.slides().entries()) {
        slide.toggleAttribute("data-in-view", inView.has(index));
      }
    };

    const handleReInit = () => {
      read();
      labelSlides(engine.slides());
      markSlidesInView();
    };

    const stopSelect = engine.listen("select", read);
    const stopReInit = engine.listen("reInit", handleReInit);
    const stopInView = engine.listen("inView", markSlidesInView);

    handleReInit();

    return () => {
      stopSelect();
      stopReInit();
      stopInView();
    };
  }, [engine]);

  return snapshot;
};

/**
 * Reports the moves the engine makes by itself: a drag, or bringing a focused slide into view.
 * Moves the root asked for are skipped while `syncingRef` is set.
 */
const useEngineMoves = (
  engine: CarouselEngine | null,
  syncingRef: React.RefObject<boolean>,
  navigate: Navigate
) => {
  const report = React.useEffectEvent(
    (selected: number, reason: CarouselChangeReason) => {
      navigate(selected, reason);
    }
  );

  React.useEffect(() => {
    if (!engine) {
      return noCleanup;
    }

    let reason: CarouselChangeReason = "drag";

    const stopPointerDown = engine.listen("pointerDown", () => {
      reason = "drag";
    });

    const stopFocusStart = engine.listen("focusStart", () => {
      reason = "focus";
    });

    const stopSelect = engine.listen("select", () => {
      if (!syncingRef.current) {
        report(engine.selected(), reason);
      }

      reason = "drag";
    });

    return () => {
      stopPointerDown();
      stopFocusStart();
      stopSelect();
    };
  }, [engine, syncingRef]);
};

interface FollowValueInput {
  engine: CarouselEngine | null;
  snapshot: EngineSnapshot;
  value: number;
  reducedMotion: boolean;
  rootRef: React.RefObject<HTMLElement | null>;
  syncingRef: React.RefObject<boolean>;
}

/**
 * Keeps the engine on the committed value, so a controlled value the owner did not change, or a
 * canceled move, sends it back. Animates only when someone can watch the move: a carousel
 * covered by another layer (a lightbox sharing its value) jumps instead, so it is already at
 * rest when that layer closes.
 */
const useFollowValue = ({
  engine,
  snapshot,
  value,
  reducedMotion,
  rootRef,
  syncingRef,
}: FollowValueInput) => {
  React.useEffect(() => {
    if (!engine || snapshot.count < 1) {
      return;
    }

    const target = clampCarouselValue(value, snapshot.count);

    if (engine.selected() === target) {
      return;
    }

    const root = rootRef.current;
    const jump = reducedMotion || !root || !isCarouselVisible(root);

    syncingRef.current = true;
    engine.scrollTo(target, jump);
    syncingRef.current = false;
  }, [engine, reducedMotion, rootRef, snapshot, syncingRef, value]);
};

// Root

type CarouselRootProps = Omit<
  useRender.ComponentProps<"section", CarouselState>,
  "defaultValue" | "dir"
> & {
  /** Zero-based index of the selected position. Controlled. */
  value?: number;
  /** Zero-based index of the selected position when uncontrolled. Defaults to 0. */
  defaultValue?: number;
  /**
   * Called when the selected position changes, with what caused it. `details.cancel()` keeps the
   * current position; a canceled drag springs back. A move to a focused slide always happens, so
   * the focused element stays in view.
   */
  onValueChange?: (value: number, details: CarouselChangeDetails) => void;
  /** Defaults to `horizontal`. */
  orientation?: CarouselOrientation;
  /** Where slides rest inside the viewport. Defaults to `start`. */
  align?: CarouselAlign;
  /** Wraps from the last position to the first and back. */
  loop?: boolean;
  /** Lets a swipe glide freely instead of settling on a slide. */
  dragFree?: boolean;
  /** Slides moved per step. `auto` moves by however many fit in the view. Defaults to 1. */
  slidesToScroll?: number | "auto";
  /** Reading direction. Defaults to the direction inherited from the page. */
  dir?: CarouselDirection;
  /** The accessible name of each slide that has none. Defaults to "1 of 5". */
  getSlideLabel?: (index: number, count: number) => string;
  /** The status announced after a move that autoplay did not make. Defaults to "Slide 2 of 5". */
  getAnnouncement?: (value: number, count: number) => string;
};

/**
 * Holds the selected position and runs the scrolling engine. Renders a `<section>` with
 * `aria-roledescription="carousel"`; name it with `aria-label`. Arrow keys follow the reading
 * direction and orientation, and Home and End go to the ends. A nested widget keeps the keys it
 * handles by calling `preventDefault()`.
 */
const CarouselRoot = ({
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  orientation = "horizontal",
  align = "start",
  loop = false,
  dragFree = false,
  slidesToScroll = 1,
  dir,
  getSlideLabel = getDefaultSlideLabel,
  getAnnouncement = getDefaultAnnouncement,
  render,
  ref,
  children,
  ...props
}: CarouselRootProps) => {
  const rootRef = React.useRef<HTMLElement>(null);
  const trackId = React.useId();

  const [value, setValue] = useControlledState(valueProp, defaultValue);

  const [viewport, setViewport] = React.useState<HTMLElement | null>(null);

  const [track, setTrack] = React.useState<HTMLElement | null>(null);

  const [autoplayStatus, setAutoplayStatus] =
    React.useState<AutoplayStatus | null>(null);

  const [autoplayController, setAutoplayController] =
    React.useState<AutoplayController | null>(null);

  const [announcement, setAnnouncement] = React.useState("");

  const progress = React.useMemo(() => createProgressStore(), []);

  // Set while the root moves the engine, so the move is not reported back.
  const syncingRef = React.useRef(false);

  const direction = useReadingDirection(rootRef, dir);
  const reducedMotion = useReducedMotion();

  const options = React.useMemo<CarouselEngineOptions>(
    () => ({
      axis: orientation === "horizontal" ? "x" : "y",
      align,
      direction,
      dragFree,
      loop,
      slidesToScroll,
    }),
    [align, direction, dragFree, loop, orientation, slidesToScroll]
  );

  const engine = useCarouselEngine(viewport, track, options, value);
  const snapshot = useEngineSnapshot(engine, value, getSlideLabel);

  const state = React.useMemo<CarouselState>(
    () => ({
      canNext: snapshot.canNext,
      canPrevious: snapshot.canPrevious,
      count: snapshot.count,
      held: autoplayStatus?.held ?? false,
      playing: autoplayStatus?.playing ?? false,
      value: clampCarouselValue(value, snapshot.count),
      direction,
      orientation,
    }),
    [autoplayStatus, direction, orientation, snapshot, value]
  );

  const navigate = React.useCallback<Navigate>(
    (target, reason, event) => {
      if (target === state.value) {
        return false;
      }

      const details = createChangeDetails(reason, event);

      onValueChange?.(target, details);

      // A focused slide is always brought into view.
      if (details.isCanceled && reason !== "focus") {
        return false;
      }

      setValue(target);

      if (reason !== "autoplay") {
        setAnnouncement(getAnnouncement(target, state.count));
      }

      if (isUserReason(reason)) {
        autoplayController?.navigated(
          event !== undefined && "nativeEvent" in event
            ? event.nativeEvent
            : event
        );
      }

      return true;
    },
    [
      autoplayController,
      getAnnouncement,
      onValueChange,
      setValue,
      state.count,
      state.value,
    ]
  );

  useEngineMoves(engine, syncingRef, navigate);
  useFollowValue({
    engine,
    reducedMotion,
    rootRef,
    snapshot,
    syncingRef,
    value,
  });

  const actions = React.useMemo<CarouselActions>(() => {
    const step = (
      action: "next" | "previous",
      reason: CarouselChangeReason
    ) => {
      const target = getCarouselTarget(action, state);

      if (target !== null) {
        navigate(target, reason);
      }
    };

    return {
      goTo: (index, reason = "imperative") => {
        navigate(clampCarouselValue(index, state.count), reason);
      },
      next: (reason = "imperative") => {
        step("next", reason);
      },
      pause: () => {
        autoplayController?.pause();
      },
      play: () => {
        autoplayController?.play();
      },
      previous: (reason = "imperative") => {
        step("previous", reason);
      },
    };
  }, [autoplayController, navigate, state]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || isEditableTarget(event.target)) {
      return;
    }

    const action = getCarouselKeyAction(event, { direction, orientation });
    const target = action && getCarouselTarget(action, state);

    if (target === null) {
      return;
    }

    event.preventDefault();
    navigate(target, "keyboard", event);
  };

  const context = React.useMemo<CarouselContextValue>(
    () => ({
      actions,
      navigate,
      progress,
      rootRef,
      setAutoplayController,
      setAutoplayStatus,
      setTrack,
      setViewport,
      state,
      trackId,
    }),
    [actions, navigate, progress, state, trackId]
  );

  const element = useRender({
    defaultTagName: "section",
    props: mergeProps<"section">(
      {
        "aria-roledescription": "carousel",
        children: (
          <>
            {children}
            {/* oxlint-disable-next-line shadcn/no-inline-styles -- the headless package ships no stylesheet. */}
            <output style={visuallyHidden}>{announcement}</output>
          </>
        ),
        onKeyDown: handleKeyDown,
        dir,
      },
      props
    ),
    ref: [rootRef, ref ?? null],
    stateAttributesMapping: {
      canNext: hidden,
      canPrevious: hidden,
      count: hidden,
      direction: hidden,
      value: hidden,
    },
    render,
    state,
  });

  return <CarouselContext value={context}>{element}</CarouselContext>;
};

const sharedStateMapping = {
  canNext: hidden,
  canPrevious: hidden,
  count: hidden,
  direction: hidden,
  held: hidden,
  playing: hidden,
  value: hidden,
};

// Viewport and track

type CarouselViewportProps = useRender.ComponentProps<"div", CarouselState>;

/** The window the slides move inside. It clips them, so it carries `overflow: hidden`. */
const CarouselViewport = ({ render, ref, ...props }: CarouselViewportProps) => {
  const { setViewport, state } = useCarouselContext("Carousel.Viewport");

  return useRender({
    defaultTagName: "div",
    // oxlint-disable-next-line shadcn/no-inline-styles -- clipping is what makes it a viewport; the headless package ships no stylesheet.
    props: mergeProps<"div">({ style: { overflow: "hidden" } }, props),
    ref: [setViewport, ref ?? null],
    stateAttributesMapping: sharedStateMapping,
    render,
    state,
  });
};

type CarouselTrackProps = useRender.ComponentProps<"div", CarouselState>;

/**
 * The row or column of slides that the engine moves. Lay it out with flex, in the direction of
 * the carousel's orientation. Previous, Next and Indicator point `aria-controls` at it.
 */
const CarouselTrack = ({ render, ref, ...props }: CarouselTrackProps) => {
  const { setTrack, state, trackId } = useCarouselContext("Carousel.Track");

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">({ id: trackId }, props),
    ref: [setTrack, ref ?? null],
    stateAttributesMapping: sharedStateMapping,
    render,
    state,
  });
};

// Slide

interface CarouselSlideState extends Record<string, unknown> {
  orientation: CarouselOrientation;
}

type CarouselSlideProps = useRender.ComponentProps<"div", CarouselSlideState>;

/**
 * One slide: a group announced as a slide and named "1 of 5" unless it has an `aria-label`.
 * `data-in-view` marks the slides in view.
 */
const CarouselSlide = ({ render, ...props }: CarouselSlideProps) => {
  const { state } = useCarouselContext("Carousel.Slide");

  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(
      { "aria-roledescription": "slide", role: "group" },
      props
    ),
    state: { orientation: state.orientation },
    render,
  });
};

// Previous and next

interface CarouselControlState extends Record<string, unknown> {
  disabled: boolean;
  orientation: CarouselOrientation;
  direction: CarouselDirection;
}

type CarouselControlProps = useRender.ComponentProps<
  "button",
  CarouselControlState
>;

const useStepControl = (
  part: string,
  action: "next" | "previous",
  { render, ...props }: CarouselControlProps
) => {
  const { state, navigate, trackId } = useCarouselContext(part);
  const target = getCarouselTarget(action, state);
  const disabled = target === null;

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        "aria-controls": trackId,
        onClick: (event) => {
          if (target !== null && !event.defaultPrevented) {
            navigate(target, "button", event);
          }
        },
      },
      props,
      // Applied last so nothing passed can make a control with nowhere to go active.
      { type: "button", disabled }
    ),
    state: {
      direction: state.direction,
      orientation: state.orientation,
      disabled,
    },
    stateAttributesMapping: { direction: hidden },
    render,
  });
};

/** Moves back one step. Disabled at the start of a carousel that does not loop. Name it. */
const CarouselPrevious = (props: CarouselControlProps) =>
  useStepControl("Carousel.Previous", "previous", props);

/** Moves on one step. Disabled at the end of a carousel that does not loop. Name it. */
const CarouselNext = (props: CarouselControlProps) =>
  useStepControl("Carousel.Next", "next", props);

// Indicator

interface CarouselIndicatorState extends Record<string, unknown> {
  index: number;
  current: boolean;
}

type CarouselIndicatorProps = useRender.ComponentProps<
  "button",
  CarouselIndicatorState
> & {
  /** The position this indicator goes to. */
  index: number;
};

/** A button for one position, with `aria-current` and `data-current` on the selected one. Name it. */
const CarouselIndicator = ({
  index,
  render,
  ...props
}: CarouselIndicatorProps) => {
  const { state, navigate, trackId } = useCarouselContext("Carousel.Indicator");
  const current = index === state.value;

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        "aria-controls": trackId,
        "aria-current": current ? "true" : undefined,
        onClick: (event) => {
          if (!event.defaultPrevented) {
            navigate(index, "indicator", event);
          }
        },
        type: "button",
      },
      props
    ),
    state: { current, index },
    stateAttributesMapping: { index: hidden },
    render,
  });
};

// Autoplay

interface CarouselAutoplayState extends Record<string, unknown> {
  playing: boolean;
  /** Paused for now by hover, focus inside the carousel, or a hidden page. Not a change to `playing`. */
  held: boolean;
}

type CarouselAutoplayProps = useRender.ComponentProps<
  "button",
  CarouselAutoplayState
> & {
  /** Time on each slide, in milliseconds. Defaults to 4000. */
  delay?: number;
  /** Whether autoplay runs. Controlled. */
  playing?: boolean;
  /**
   * Whether autoplay runs at first, when uncontrolled. When omitted it starts paused and plays
   * once mounted, unless the system asks for reduced motion.
   */
  defaultPlaying?: boolean;
  /**
   * Called when autoplay starts or stops, with what caused it. A move by a person stops it with
   * `navigation`; `details.cancel()` keeps it playing.
   */
  onPlayingChange?: (
    playing: boolean,
    details: CarouselAutoplayChangeDetails
  ) => void;
};

/** Holds autoplay while the pointer or focus is inside the root, or the page is hidden. */
const useAutoplayHold = (
  rootRef: React.RefObject<HTMLElement | null>,
  buttonRef: React.RefObject<HTMLButtonElement | null>
) => {
  const [held, setHeld] = React.useState(false);

  React.useEffect(() => {
    const root = rootRef.current;

    if (!root) {
      return noCleanup;
    }

    let hovered = false;
    let focused = false;

    const update = () => {
      setHeld(hovered || focused || document.hidden);
    };

    const handlePointerEnter = () => {
      hovered = true;
      update();
    };

    const handlePointerLeave = () => {
      hovered = false;
      update();
    };

    const handleFocusIn = (event: FocusEvent) => {
      // Focus on the autoplay button must not hold the timer it just started.
      focused = !(
        event.target instanceof Node &&
        buttonRef.current?.contains(event.target) === true
      );
      update();
    };

    const handleFocusOut = (event: FocusEvent) => {
      if (
        !(
          event.relatedTarget instanceof Node &&
          root.contains(event.relatedTarget)
        )
      ) {
        focused = false;
        update();
      }
    };

    root.addEventListener("pointerenter", handlePointerEnter);
    root.addEventListener("pointerleave", handlePointerLeave);
    root.addEventListener("focusin", handleFocusIn);
    root.addEventListener("focusout", handleFocusOut);
    document.addEventListener("visibilitychange", update);

    return () => {
      root.removeEventListener("pointerenter", handlePointerEnter);
      root.removeEventListener("pointerleave", handlePointerLeave);
      root.removeEventListener("focusin", handleFocusIn);
      root.removeEventListener("focusout", handleFocusOut);
      document.removeEventListener("visibilitychange", update);
    };
  }, [buttonRef, rootRef]);

  return held;
};

interface AutoplayClockInput {
  running: boolean;
  held: boolean;
  delay: number;
  value: number;
  progress: ProgressStore;
  /** Called when the slide's time is up. Returns false when nothing moved or stopped. */
  advance: () => boolean;
}

/**
 * A frame clock that fills progress from 0 to 1 over `delay`, then advances. A move by anyone
 * restarts it. While stopped, progress sits at 1.
 */
const useAutoplayClock = ({
  running,
  held,
  delay,
  value,
  progress,
  advance,
}: AutoplayClockInput) => {
  // Set once the clock has asked to advance, so it asks once rather than every frame.
  const waitingRef = React.useRef(false);

  // Restart whenever the slide changes, whoever changed it, or the clock starts or stops.
  const [cycle, setCycle] = React.useState({ running, value });

  if (cycle.running !== running || cycle.value !== value) {
    setCycle({ running, value });
  }

  React.useEffect(() => {
    waitingRef.current = false;
    progress.set(cycle.running ? 0 : 1);
  }, [cycle, progress]);

  const tick = React.useEffectEvent((elapsed: number) => {
    if (held || waitingRef.current) {
      return;
    }

    const next = advanceAutoplayProgress(progress.get(), elapsed, delay);

    progress.set(next.progress);

    if (!next.done) {
      return;
    }

    waitingRef.current = true;

    // A canceled move starts the slide's time again.
    if (!advance()) {
      waitingRef.current = false;
      progress.set(0);
    }
  });

  React.useEffect(() => {
    if (!running) {
      return noCleanup;
    }

    let frame = 0;
    let last = performance.now();

    const step = (now: number) => {
      tick(now - last);
      last = now;
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [running]);
};

/**
 * Advances the slides on a timer and is the button that starts and stops it, so a carousel that
 * plays always has a way to stop. It waits while the pointer or focus is inside the carousel or
 * the page is hidden, and a move by a person stops it. At the end of a carousel that does not
 * loop, it stops. Under reduced motion it starts paused, and its moves skip the animation.
 */
const CarouselAutoplay = ({
  delay = 4000,
  playing: playingProp,
  defaultPlaying,
  onPlayingChange,
  render,
  ref,
  ...props
}: CarouselAutoplayProps) => {
  const {
    state,
    navigate,
    progress,
    rootRef,
    setAutoplayController,
    setAutoplayStatus,
  } = useCarouselContext("Carousel.Autoplay");

  const buttonRef = React.useRef<HTMLButtonElement>(null);

  const [playing, setPlaying] = useControlledState(
    playingProp,
    defaultPlaying ?? false
  );

  const held = useAutoplayHold(rootRef, buttonRef);

  /** Starts or stops autoplay. Returns false when a callback canceled it. */
  const changePlaying = (
    next: boolean,
    reason: CarouselAutoplayChangeReason,
    event?: ChangeEvent
  ) => {
    if (next === playing) {
      return true;
    }

    const details = createChangeDetails(reason, event);

    onPlayingChange?.(next, details);

    if (details.isCanceled) {
      return false;
    }

    setPlaying(next);

    return true;
  };

  const changeRef = React.useRef(changePlaying);

  React.useLayoutEffect(() => {
    changeRef.current = changePlaying;
  });

  // Resolve an omitted default once mounted, where the system's motion setting can be read.
  const resolveDefault = React.useEffectEvent(() => {
    if (
      playingProp === undefined &&
      defaultPlaying === undefined &&
      !prefersReducedMotion()
    ) {
      setPlaying(true);
    }
  });

  React.useEffect(() => {
    resolveDefault();
  }, []);

  React.useEffect(() => {
    setAutoplayController({
      navigated: (event) => {
        changeRef.current(false, "navigation", event);
      },
      pause: () => {
        changeRef.current(false, "imperative");
      },
      play: () => {
        changeRef.current(true, "imperative");
      },
    });

    return () => {
      setAutoplayController(null);
    };
  }, [setAutoplayController]);

  React.useEffect(() => {
    setAutoplayStatus({ held, playing });
  }, [held, playing, setAutoplayStatus]);

  React.useEffect(
    () => () => {
      setAutoplayStatus(null);
    },
    [setAutoplayStatus]
  );

  useAutoplayClock({
    advance: () => {
      const target = getAutoplayTarget(state);

      // At the end of a carousel that does not loop, autoplay stops.
      if (target === null) {
        return changeRef.current(false, "navigation");
      }

      return navigate(target, "autoplay");
    },
    running: playing && state.count > 1,
    value: state.value,
    delay,
    held,
    progress,
  });

  return useRender({
    defaultTagName: "button",
    props: mergeProps<"button">(
      {
        onClick: (event) => {
          if (!event.defaultPrevented) {
            changePlaying(!playing, "toggle", event);
          }
        },
        type: "button",
      },
      props
    ),
    ref: [buttonRef, ref ?? null],
    state: { held, playing },
    render,
  });
};

export {
  CarouselAutoplay,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselRoot,
  CarouselSlide,
  CarouselTrack,
  CarouselViewport,
  useCarousel,
  useCarouselProgress,
};

export type {
  CarouselActions,
  CarouselApi,
  CarouselAutoplayChangeDetails,
  CarouselAutoplayProps,
  CarouselAutoplayState,
  CarouselChangeDetails,
  CarouselControlProps,
  CarouselControlState,
  CarouselIndicatorProps,
  CarouselIndicatorState,
  CarouselProgress,
  CarouselRootProps,
  CarouselSlideProps,
  CarouselSlideState,
  CarouselState,
  CarouselTrackProps,
  CarouselViewportProps,
};
