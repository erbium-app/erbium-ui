import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import {
  Carousel as CarouselPrimitive,
  useCarousel,
  useCarouselProgress,
} from "@erbium-ui/react/carousel";
import type {
  CarouselApi,
  CarouselAutoplayProps as CarouselAutoplayPrimitiveProps,
  CarouselOrientation,
  CarouselRootProps,
  CarouselState,
} from "@erbium-ui/react/carousel";
import { cva } from "class-variance-authority";
import { useMotionValue } from "motion/react";
import * as React from "react";

import { StepIndicator, StepIndicatorItem } from "../blocks/step-indicator";
import { cn } from "../lib/utils";
import { Button } from "./button";
import { Icon } from "./icon";
import { StatefulIcon } from "./stateful-icon";

/** `useCarousel()`'s return: the carousel's state and actions. */
type CarouselContextValue = CarouselApi;

/** Base UI's prop types do not admit data-* keys in object literals. */
const dataAttributes = (attributes: Record<string, string | undefined>) =>
  attributes;

type CarouselProps = Omit<CarouselRootProps, "className" | "render"> & {
  className?: string;
};

/**
 * Slides that move by drag, buttons, keys, dots and autoplay. Name it with `aria-label`.
 * Behavior comes from `@erbium-ui/react/carousel`; this adds the gap and surface bleed.
 */
const Carousel = ({ className, ...props }: CarouselProps) => (
  <CarouselPrimitive.Root
    data-slot="carousel"
    className={cn(
      "relative [--carousel-gap:--spacing(4)]",
      // Room outside the slides for surface rims and shadows. Along the scroll
      // axis it stays under half the gap, so a neighbour never shows its edge.
      "[--carousel-bleed:min(var(--spacing),calc(var(--carousel-gap)/2))] [--carousel-cross-bleed:--spacing(2)]",
      className
    )}
    {...props}
  />
);

/*
 * The viewport extends past the carousel by the bleed so slide surfaces keep their
 * rims and shadows; the track's margins and padding cancel it out. The engine measures
 * the track, so each slide still rests exactly on the carousel's edge.
 */
const carouselViewportVariants = cva("overflow-hidden", {
  variants: {
    orientation: {
      horizontal: "-mx-(--carousel-bleed) -my-(--carousel-cross-bleed)",
      vertical: "-mx-(--carousel-cross-bleed) -my-(--carousel-bleed)",
    },
  },
});

const carouselSlidesVariants = cva("flex", {
  variants: {
    orientation: {
      horizontal:
        "ms-[calc(var(--carousel-bleed)-var(--carousel-gap))] me-(--carousel-bleed) py-(--carousel-cross-bleed)",
      vertical:
        "mt-[calc(var(--carousel-bleed)-var(--carousel-gap))] mb-(--carousel-bleed) flex-col px-(--carousel-cross-bleed)",
    },
  },
});

/** The viewport and track that hold the slides. `className` styles the track. */
const CarouselSlides = ({
  className,
  ...props
}: React.ComponentProps<"div">) => {
  const { state } = useCarousel();

  return (
    <CarouselPrimitive.Viewport
      data-slot="carousel-viewport"
      className={carouselViewportVariants({ orientation: state.orientation })}
    >
      <CarouselPrimitive.Track
        data-slot="carousel-slides"
        className={carouselSlidesVariants({
          className,
          orientation: state.orientation,
        })}
        {...props}
      />
    </CarouselPrimitive.Viewport>
  );
};

type CarouselSlideProps = React.ComponentProps<"div"> & {
  render?: useRender.RenderProp<{ orientation: CarouselOrientation }>;
};

/** One slide. Size it with `basis-*`; the default fills the viewport. */
const CarouselSlide = ({ className, ...props }: CarouselSlideProps) => {
  const { state } = useCarousel();

  return (
    <CarouselPrimitive.Slide
      data-slot="carousel-slide"
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        state.orientation === "horizontal"
          ? "ps-(--carousel-gap)"
          : "pt-(--carousel-gap)",
        className
      )}
      {...props}
    />
  );
};

const carouselControlVariants = cva(
  "absolute touch-manipulation rounded-full",
  {
    compoundVariants: [
      {
        className: "-inset-s-12",
        direction: "previous",
        orientation: "horizontal",
      },
      {
        className: "-inset-e-12",
        direction: "next",
        orientation: "horizontal",
      },
      { className: "-top-12", direction: "previous", orientation: "vertical" },
      { className: "-bottom-12", direction: "next", orientation: "vertical" },
    ],
    variants: {
      direction: {
        next: "",
        previous: "",
      },
      orientation: {
        horizontal: "inset-y-0 my-auto",
        vertical: "inset-x-0 mx-auto",
      },
    },
  }
);

type CarouselControlProps = React.ComponentProps<typeof Button>;

const CarouselPrevious = ({
  className,
  variant = "outline",
  size = "icon-sm",
  children,
  ...props
}: CarouselControlProps) => {
  const { state } = useCarousel();

  return (
    <CarouselPrimitive.Previous
      data-slot="carousel-previous"
      render={<Button variant={variant} size={size} {...props} />}
      className={carouselControlVariants({
        className,
        direction: "previous",
        orientation: state.orientation,
      })}
    >
      {children ?? (
        <>
          {state.orientation === "horizontal" ? (
            <Icon name="chevron-left" className="rtl:rotate-180" />
          ) : (
            <Icon name="chevron-up" />
          )}
          <span className="sr-only">Previous slide</span>
        </>
      )}
    </CarouselPrimitive.Previous>
  );
};

const CarouselNext = ({
  className,
  variant = "outline",
  size = "icon-sm",
  children,
  ...props
}: CarouselControlProps) => {
  const { state } = useCarousel();

  return (
    <CarouselPrimitive.Next
      data-slot="carousel-next"
      render={<Button variant={variant} size={size} {...props} />}
      className={carouselControlVariants({
        className,
        direction: "next",
        orientation: state.orientation,
      })}
    >
      {children ?? (
        <>
          {state.orientation === "horizontal" ? (
            <Icon name="chevron-right" className="rtl:rotate-180" />
          ) : (
            <Icon name="chevron-down" />
          )}
          <span className="sr-only">Next slide</span>
        </>
      )}
    </CarouselPrimitive.Next>
  );
};

/** Autoplay progress as a motion value, so the indicator fills every frame without re-rendering. */
const useProgressMotionValue = () => {
  const source = useCarouselProgress();
  const progress = useMotionValue(source.get());

  React.useEffect(
    () =>
      source.subscribe((next) => {
        progress.set(next);
      }),
    [progress, source]
  );

  return progress;
};

/**
 * One dot per position, kept in sync with the carousel. Select a dot to move to it.
 * While `CarouselAutoplay` plays, the current dot fills with the time left on the slide.
 * Seven dots show at once, following the current one; change it with `maxVisible`.
 */
const CarouselIndicator = ({
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof StepIndicator>,
  | "autoplay"
  | "count"
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "progress"
  | "variant"
  | "orientation"
  | "children"
>) => {
  const { state, actions } = useCarousel();
  const progress = useProgressMotionValue();

  if (state.count < 2) {
    return null;
  }

  return (
    <StepIndicator
      data-slot="carousel-indicator"
      aria-label="Slides"
      variant="dots"
      orientation={state.orientation}
      count={state.count}
      maxVisible={7}
      value={state.value}
      progress={progress}
      onValueChange={(index) => {
        actions.goTo(index, "indicator");
      }}
      className={cn(
        state.orientation === "horizontal"
          ? "mt-4 w-full justify-center"
          : "absolute inset-y-0 -inset-e-8 justify-center",
        className
      )}
      {...props}
    >
      {Array.from({ length: state.count }, (_, index) => (
        <StepIndicatorItem
          // oxlint-disable-next-line react-doctor/no-array-index-as-key -- a dot is a scroll position; its index is its identity.
          key={index}
          index={index}
          label={`Go to slide ${index + 1}`}
          // A slide is a peer, not a step in a process.
          aria-current={index === state.value ? "true" : undefined}
        />
      ))}
    </StepIndicator>
  );
};

type CarouselCounterProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** Customize the text, e.g. `render={(props, { value, count }) => <span {...props}>…</span>}`. */
  render?: useRender.RenderProp<CarouselState>;
};

/** The selected position as text, e.g. "2 / 5". */
const CarouselCounter = ({
  className,
  render,
  ...props
}: CarouselCounterProps) => {
  const { state } = useCarousel();

  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        children:
          state.count > 0 ? `${state.value + 1} / ${state.count}` : null,
        className: cn(
          "text-control-sm text-muted-foreground tabular-nums",
          className
        ),
        ...dataAttributes({ "data-slot": "carousel-counter" }),
      },
      props
    ),
    render,
    state,
  });
};

type CarouselAutoplayProps = CarouselControlProps &
  Pick<
    CarouselAutoplayPrimitiveProps,
    "delay" | "playing" | "defaultPlaying" | "onPlayingChange"
  >;

/**
 * Advances the slides on a timer and renders the button that starts and stops it.
 * It waits while the carousel is hovered or focused, stops when someone navigates or a
 * carousel that does not loop reaches its end, and starts paused under reduced motion.
 */
const CarouselAutoplay = ({
  delay,
  playing,
  defaultPlaying,
  onPlayingChange,
  className,
  variant = "outline",
  size = "icon-sm",
  children,
  ...props
}: CarouselAutoplayProps) => {
  const { state } = useCarousel();

  return (
    <CarouselPrimitive.Autoplay
      data-slot="carousel-autoplay"
      delay={delay}
      playing={playing}
      defaultPlaying={defaultPlaying}
      onPlayingChange={onPlayingChange}
      render={<Button variant={variant} size={size} {...props} />}
      className={cn("rounded-full", className)}
    >
      {children ?? (
        <>
          <StatefulIcon
            state={state.playing ? "pause" : "play"}
            icons={{ pause: <Icon name="pause" />, play: <Icon name="play" /> }}
          />
          <span className="sr-only">
            {state.playing ? "Pause slides" : "Play slides"}
          </span>
        </>
      )}
    </CarouselPrimitive.Autoplay>
  );
};

export {
  Carousel,
  CarouselAutoplay,
  CarouselCounter,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselSlide,
  CarouselSlides,
};

export { useCarousel } from "@erbium-ui/react/carousel";

export type {
  CarouselAutoplayProps,
  CarouselContextValue,
  CarouselCounterProps,
  CarouselProps,
  CarouselSlideProps,
};

export type {
  CarouselActions,
  CarouselAlign,
  CarouselAutoplayChangeDetails,
  CarouselAutoplayChangeReason,
  CarouselChangeDetails,
  CarouselChangeReason,
  CarouselDirection,
  CarouselOrientation,
  CarouselState,
} from "@erbium-ui/react/carousel";
