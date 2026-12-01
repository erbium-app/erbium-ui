import type {
  CarouselEngine,
  CarouselEngineEvent,
  CarouselEngineOptions,
} from "../src/carousel/engine";

/**
 * A stand-in for the scrolling engine. jsdom has no layout, so Embla measures nothing there: this
 * gives one position per slide, moves instantly, and lets a test drag or focus like Embla would.
 */
class FakeCarouselEngine implements CarouselEngine {
  index: number;
  options: CarouselEngineOptions;
  destroyed = false;
  readonly track: HTMLElement;
  readonly scrolls: { index: number; jump: boolean }[] = [];
  readonly reInits: CarouselEngineOptions[] = [];
  private readonly listeners = new Map<CarouselEngineEvent, Set<() => void>>();

  constructor(
    track: HTMLElement,
    options: CarouselEngineOptions,
    startIndex: number
  ) {
    this.track = track;
    this.options = options;
    this.index = Math.min(Math.max(startIndex, 0), this.snapCount() - 1);
  }

  selected = () => this.index;

  snapCount = () => this.track.children.length;

  canPrevious = () =>
    this.snapCount() > 1 && (this.options.loop || this.index > 0);

  canNext = () =>
    this.snapCount() > 1 &&
    (this.options.loop || this.index < this.snapCount() - 1);

  scrollTo = (index: number, jump: boolean) => {
    this.scrolls.push({ index, jump });
    this.select(index);
  };

  slides = () =>
    [...this.track.children].filter(
      (child): child is HTMLElement => child instanceof HTMLElement
    );

  slidesInView = () => [this.index];

  listen = (event: CarouselEngineEvent, listener: () => void) => {
    const set = this.listeners.get(event) ?? new Set();

    set.add(listener);
    this.listeners.set(event, set);

    return () => {
      set.delete(listener);
    };
  };

  reInit = (options: CarouselEngineOptions) => {
    this.options = options;
    this.reInits.push(options);
    this.emit("reInit");
  };

  destroy = () => {
    this.destroyed = true;
  };

  /** A drag released over another position, as Embla reports it. */
  drag(index: number) {
    this.emit("pointerDown");
    this.select(index);
  }

  /** Tab moved focus into a slide outside the view, and the engine brought it in. */
  focusSlide(index: number) {
    this.emit("focusStart");
    this.select(index);
  }

  emit(event: CarouselEngineEvent) {
    for (const listener of this.listeners.get(event) ?? []) {
      listener();
    }
  }

  private select(index: number) {
    const next = Math.min(Math.max(index, 0), this.snapCount() - 1);

    if (next !== this.index) {
      this.index = next;
      this.emit("select");
    }
  }
}

const engines: FakeCarouselEngine[] = [];

const createFakeCarouselEngine = (
  _viewport: HTMLElement,
  track: HTMLElement,
  options: CarouselEngineOptions,
  startIndex: number
) => {
  const engine = new FakeCarouselEngine(track, options, startIndex);

  engines.push(engine);

  return engine;
};

/** The engine the most recent carousel created. */
const latestEngine = () => {
  const engine = engines.at(-1);

  if (!engine) {
    throw new Error("No carousel engine was created.");
  }

  return engine;
};

export { createFakeCarouselEngine, FakeCarouselEngine, latestEngine };
