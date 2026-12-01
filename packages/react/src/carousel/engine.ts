import EmblaCarousel from "embla-carousel";
import type { EmblaCarouselType, EmblaEventType } from "embla-carousel";

import type { CarouselAlign, CarouselDirection } from "./core";

/** Engine events, named for what Erbium reads from them. */
type CarouselEngineEvent =
  | "select"
  | "pointerDown"
  | "focusStart"
  | "settle"
  | "reInit"
  | "inView";

interface CarouselEngineOptions {
  axis: "x" | "y";
  align: CarouselAlign;
  direction: CarouselDirection;
  loop: boolean;
  dragFree: boolean;
  slidesToScroll: number | "auto";
}

/**
 * What the carousel needs from the scrolling engine. Embla implements it here, and nothing else
 * imports Embla, so its API and types stay out of the package's surface.
 */
interface CarouselEngine {
  selected: () => number;
  snapCount: () => number;
  canPrevious: () => boolean;
  canNext: () => boolean;
  /** Moves to a position. `jump` skips the animation. */
  scrollTo: (index: number, jump: boolean) => void;
  slides: () => readonly HTMLElement[];
  slidesInView: () => readonly number[];
  /** Listens for an event. Returns the function that stops listening. */
  listen: (event: CarouselEngineEvent, listener: () => void) => () => void;
  /** Applies new options and keeps the selected position. */
  reInit: (options: CarouselEngineOptions) => void;
  destroy: () => void;
}

// Embla emits `slideFocus` after the move it makes for a focused slide; `slideFocusStart` comes
// before it, so the move can be reported as caused by focus.
const emblaEvents: Record<CarouselEngineEvent, EmblaEventType> = {
  focusStart: "slideFocusStart",
  inView: "slidesInView",
  pointerDown: "pointerDown",
  reInit: "reInit",
  select: "select",
  settle: "settle",
};

const createCarouselEngine = (
  viewport: HTMLElement,
  track: HTMLElement,
  options: CarouselEngineOptions,
  startIndex: number
): CarouselEngine => {
  const embla: EmblaCarouselType = EmblaCarousel(viewport, {
    ...options,
    container: track,
    startIndex,
  });

  return {
    canNext: () => embla.canScrollNext(),
    canPrevious: () => embla.canScrollPrev(),
    destroy: () => {
      embla.destroy();
    },
    listen: (event, listener) => {
      const name = emblaEvents[event];

      embla.on(name, listener);

      return () => {
        embla.off(name, listener);
      };
    },
    // Embla keeps the selected position across a re-init unless `startIndex` is passed.
    reInit: (next) => {
      embla.reInit({ ...next, container: track });
    },
    scrollTo: (index, jump) => {
      embla.scrollTo(index, jump);
    },
    selected: () => embla.selectedScrollSnap(),
    slides: () => embla.slideNodes(),
    slidesInView: () => embla.slidesInView(),
    snapCount: () => embla.scrollSnapList().length,
  };
};

export { createCarouselEngine };

export type { CarouselEngine, CarouselEngineEvent, CarouselEngineOptions };
