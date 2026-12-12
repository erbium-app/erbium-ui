import {
  CarouselAutoplay,
  CarouselIndicator,
  CarouselNext,
  CarouselPrevious,
  CarouselRoot,
  CarouselSlide,
  CarouselTrack,
  CarouselViewport,
} from "./parts";

/**
 * Slides that move by drag, buttons, keys, indicators and autoplay: `Root` holds the position,
 * `Viewport` clips the `Track` of `Slide`s, and `Previous`, `Next`, `Indicator` and `Autoplay`
 * are buttons. The scrolling engine stays internal.
 */
const Carousel = {
  Autoplay: CarouselAutoplay,
  Indicator: CarouselIndicator,
  Next: CarouselNext,
  Previous: CarouselPrevious,
  Root: CarouselRoot,
  Slide: CarouselSlide,
  Track: CarouselTrack,
  Viewport: CarouselViewport,
};

export { Carousel };

export { useCarousel, useCarouselProgress } from "./parts";
