import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { latestEngine } from "../../test/carousel-engine";
import { Carousel, useCarousel } from "./index";
import type { CarouselAutoplayProps, CarouselRootProps } from "./index";

// jsdom has no layout, so Embla measures nothing there. The stand-in gives one position per slide.
vi.mock(import("./engine"), async () => {
  const { createFakeCarouselEngine } =
    await import("../../test/carousel-engine");

  return { createCarouselEngine: createFakeCarouselEngine };
});

type OnValueChange = NonNullable<CarouselRootProps["onValueChange"]>;

type OnPlayingChange = NonNullable<CarouselAutoplayProps["onPlayingChange"]>;

const Indicators = () => {
  const { state } = useCarousel();

  return Array.from({ length: state.count }, (_, index) => (
    <Carousel.Indicator
      // oxlint-disable-next-line react-doctor/no-array-index-as-key -- an indicator is a position; its index is its identity.
      key={index}
      index={index}
      aria-label={`Go to slide ${index + 1}`}
    />
  ));
};

const GoToLast = () => {
  const { actions } = useCarousel();

  return (
    <button
      type="button"
      onClick={() => {
        actions.goTo(2);
      }}
    >
      Go to 3
    </button>
  );
};

type ExampleProps = Partial<CarouselRootProps> & {
  autoplay?: Partial<CarouselAutoplayProps>;
  firstSlideLabel?: string;
  children?: React.ReactNode;
};

const Example = ({
  autoplay,
  firstSlideLabel,
  children,
  ...props
}: ExampleProps) => (
  <Carousel.Root aria-label="Numbers" {...props}>
    <Carousel.Viewport data-testid="viewport">
      <Carousel.Track data-testid="track">
        <Carousel.Slide aria-label={firstSlideLabel}>One</Carousel.Slide>
        <Carousel.Slide>Two</Carousel.Slide>
        <Carousel.Slide>Three</Carousel.Slide>
      </Carousel.Track>
    </Carousel.Viewport>
    <Carousel.Previous>Previous</Carousel.Previous>
    <Carousel.Next>Next</Carousel.Next>
    <Indicators />
    <GoToLast />
    {autoplay ? (
      <Carousel.Autoplay {...autoplay}>Autoplay</Carousel.Autoplay>
    ) : null}
    {children}
  </Carousel.Root>
);

const root = () => screen.getByRole("region", { name: "Numbers" });

const slide = (index: number) => screen.getAllByRole("group")[index];

const button = (name: string) =>
  screen.getByRole<HTMLButtonElement>("button", { name });

const hasData = (element: HTMLElement | undefined, name: string) =>
  element !== undefined && Object.hasOwn(element.dataset, name);

const selected = () => latestEngine().selected();

const press = (target: Element, key: string, init: KeyboardEventInit = {}) =>
  fireEvent.keyDown(target, { key, ...init });

const useClock = () => {
  vi.useFakeTimers({
    toFake: [
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
      "setTimeout",
      "clearTimeout",
    ],
  });
};

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

const cancel: OnValueChange = (_, details) => {
  details.cancel();
};

const keepPlaying: OnPlayingChange = (_, details) => {
  details.cancel();
};

const reducedMotion = (query: string) => ({
  addEventListener: () => {
    // The setting never changes in this test.
  },
  matches: query.includes("reduce"),
  removeEventListener: () => {
    // The setting never changes in this test.
  },
});

describe("Carousel parts", () => {
  it("describes the carousel and its slides", () => {
    render(<Example firstSlideLabel="Cover" />);

    expect({
      firstInView: hasData(slide(0), "inView"),
      firstLabel: slide(0)?.getAttribute("aria-label"),
      nextControls: button("Next").getAttribute("aria-controls"),
      roleDescription: root().getAttribute("aria-roledescription"),
      secondInView: hasData(slide(1), "inView"),
      secondLabel: slide(1)?.getAttribute("aria-label"),
      slideRole: slide(1)?.getAttribute("aria-roledescription"),
      viewportOverflow: screen.getByTestId("viewport").style.overflow,
    }).toStrictEqual({
      firstInView: true,
      firstLabel: "Cover",
      nextControls: screen.getByTestId("track").id,
      roleDescription: "carousel",
      secondInView: false,
      secondLabel: "2 of 3",
      slideRole: "slide",
      viewportOverflow: "hidden",
    });
  });

  it("starts at the default value", () => {
    render(<Example defaultValue={2} />);

    expect({
      current: button("Go to slide 3").getAttribute("aria-current"),
      nextDisabled: button("Next").disabled,
      selected: selected(),
    }).toStrictEqual({ current: "true", nextDisabled: true, selected: 2 });
  });

  it("moves with the buttons and announces where it went", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<OnValueChange>();

    render(<Example onValueChange={onValueChange} />);

    const previousDisabled = button("Previous").disabled;

    await user.click(button("Next"));

    const [value, details] = onValueChange.mock.calls[0] ?? [];

    expect({
      previousDisabled,
      value,
      previousEnabledAfter: !button("Previous").disabled,
      reason: details?.reason,
      selected: selected(),
      status: screen.getByRole("status").textContent,
    }).toStrictEqual({
      previousDisabled: true,
      previousEnabledAfter: true,
      reason: "button",
      selected: 1,
      status: "Slide 2 of 3",
      value: 1,
    });
  });

  it("keeps its place when a change is canceled", async () => {
    const user = userEvent.setup();

    render(<Example onValueChange={cancel} />);

    await user.click(button("Next"));

    expect({
      scrolls: latestEngine().scrolls.length,
      selected: selected(),
    }).toStrictEqual({ scrolls: 0, selected: 0 });
  });

  it("reports a drag and springs back when it is canceled", () => {
    const onValueChange = vi.fn<OnValueChange>(cancel);

    render(<Example onValueChange={onValueChange} />);

    act(() => {
      latestEngine().drag(1);
    });

    expect({
      reason: onValueChange.mock.calls[0]?.[1].reason,
      selected: selected(),
    }).toStrictEqual({ reason: "drag", selected: 0 });
  });

  it("brings a focused slide into view even when the change is canceled", () => {
    const onValueChange = vi.fn<OnValueChange>(cancel);

    render(<Example onValueChange={onValueChange} />);

    act(() => {
      latestEngine().focusSlide(2);
    });

    expect({
      reason: onValueChange.mock.calls[0]?.[1].reason,
      selected: selected(),
    }).toStrictEqual({ reason: "focus", selected: 2 });
  });

  it("returns to a controlled value its owner did not change", () => {
    const onValueChange = vi.fn<OnValueChange>();

    render(<Example value={0} onValueChange={onValueChange} />);

    act(() => {
      latestEngine().drag(2);
    });

    expect({
      reported: onValueChange.mock.calls[0]?.[0],
      selected: selected(),
    }).toStrictEqual({ reported: 2, selected: 0 });
  });

  it("follows a controlled value", () => {
    const { rerender } = render(<Example value={0} />);

    rerender(<Example value={2} />);

    expect(selected()).toBe(2);
  });

  it("moves with an indicator and with actions", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn<OnValueChange>();

    render(<Example onValueChange={onValueChange} />);

    await user.click(button("Go to slide 2"));

    const currentAfterIndicator = hasData(button("Go to slide 2"), "current");

    await user.click(button("Go to 3"));

    expect({
      currentAfterIndicator,
      reasons: onValueChange.mock.calls.map(([value, details]) => [
        value,
        details.reason,
      ]),
    }).toStrictEqual({
      currentAfterIndicator: true,
      reasons: [
        [1, "indicator"],
        [2, "imperative"],
      ],
    });
  });

  it("wraps with loop", async () => {
    const user = userEvent.setup();

    render(<Example loop />);

    const previousEnabled = !button("Previous").disabled;

    await user.click(button("Previous"));

    expect({ previousEnabled, selected: selected() }).toStrictEqual({
      previousEnabled: true,
      selected: 2,
    });
  });

  it("passes new options to the running engine", () => {
    const { rerender } = render(<Example />);
    const engine = latestEngine();

    rerender(<Example loop />);

    expect({
      loop: engine.reInits.at(-1)?.loop,
      same: latestEngine() === engine,
    }).toStrictEqual({ loop: true, same: true });
  });
});

describe("Carousel keyboard", () => {
  it("moves with arrows, Home and End", () => {
    const onValueChange = vi.fn<OnValueChange>();

    render(<Example onValueChange={onValueChange} />);

    press(root(), "ArrowRight");
    const afterArrow = selected();

    press(root(), "End");
    const afterEnd = selected();

    press(root(), "Home");

    expect({
      afterArrow,
      afterEnd,
      afterHome: selected(),
      reason: onValueChange.mock.calls[0]?.[1].reason,
    }).toStrictEqual({
      afterArrow: 1,
      afterEnd: 2,
      afterHome: 0,
      reason: "keyboard",
    });
  });

  it("follows the reading direction", () => {
    render(<Example dir="rtl" />);

    press(root(), "ArrowLeft");

    expect(selected()).toBe(1);
  });

  it("moves down a vertical carousel", () => {
    render(<Example orientation="vertical" />);

    press(root(), "ArrowRight");
    const afterAcross = selected();

    press(root(), "ArrowDown");

    expect({
      afterAcross,
      afterDown: selected(),
      orientation: root().dataset.orientation,
    }).toStrictEqual({
      afterAcross: 0,
      afterDown: 1,
      orientation: "vertical",
    });
  });

  it("leaves chords, fields and claimed keys alone", () => {
    render(
      <Example>
        <input aria-label="Search" />
      </Example>
    );

    press(root(), "ArrowRight", { altKey: true });
    press(screen.getByRole("textbox", { name: "Search" }), "ArrowRight");

    const claimed = new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: "ArrowRight",
    });

    claimed.preventDefault();
    fireEvent(root(), claimed);

    expect(selected()).toBe(0);
  });
});

describe("Carousel autoplay", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("plays once mounted and advances after the delay", () => {
    useClock();

    const onValueChange = vi.fn<OnValueChange>();

    render(
      <Example autoplay={{ delay: 1000 }} onValueChange={onValueChange} />
    );

    const playing = [
      hasData(button("Autoplay"), "playing"),
      hasData(root(), "playing"),
    ];

    advance(1100);

    expect({
      playing,
      reason: onValueChange.mock.calls[0]?.[1].reason,
      selected: selected(),
      // Autoplay moves are not announced.
      status: screen.getByRole("status").textContent,
    }).toStrictEqual({
      playing: [true, true],
      reason: "autoplay",
      selected: 1,
      status: "",
    });
  });

  it("waits while the pointer is over the carousel", () => {
    useClock();
    render(<Example autoplay={{ delay: 1000 }} />);

    fireEvent.pointerEnter(root());
    advance(3000);

    const whileHeld = { held: hasData(root(), "held"), selected: selected() };

    fireEvent.pointerLeave(root());
    advance(1100);

    expect({ after: selected(), whileHeld }).toStrictEqual({
      after: 1,
      whileHeld: { held: true, selected: 0 },
    });
  });

  it("stops when someone navigates", () => {
    useClock();

    const onPlayingChange = vi.fn<OnPlayingChange>();

    render(<Example autoplay={{ onPlayingChange }} />);

    fireEvent.click(button("Next"));

    expect({
      calls: onPlayingChange.mock.calls.map(([playing, details]) => [
        playing,
        details.reason,
      ]),
      playing: hasData(root(), "playing"),
    }).toStrictEqual({ calls: [[false, "navigation"]], playing: false });
  });

  it("keeps playing when the stop is canceled", () => {
    useClock();
    render(<Example autoplay={{ onPlayingChange: keepPlaying }} />);

    fireEvent.click(button("Next"));

    expect(hasData(root(), "playing")).toBeTruthy();
  });

  it("toggles with its button", () => {
    useClock();

    const onPlayingChange = vi.fn<OnPlayingChange>();

    render(<Example autoplay={{ onPlayingChange }} />);

    fireEvent.click(button("Autoplay"));

    expect({
      playing: hasData(root(), "playing"),
      reason: onPlayingChange.mock.calls[0]?.[1].reason,
    }).toStrictEqual({ playing: false, reason: "toggle" });
  });

  it("stops at the end of a carousel that does not loop", () => {
    useClock();

    const onPlayingChange = vi.fn<OnPlayingChange>();

    render(
      <Example defaultValue={2} autoplay={{ delay: 1000, onPlayingChange }} />
    );

    advance(1100);

    expect({
      reason: onPlayingChange.mock.calls[0]?.[1].reason,
      selected: selected(),
    }).toStrictEqual({ reason: "navigation", selected: 2 });
  });

  it("starts paused under reduced motion, and plays without animating when asked", () => {
    useClock();
    vi.stubGlobal("matchMedia", reducedMotion);

    render(<Example autoplay={{ delay: 1000 }} />);

    advance(3000);

    const paused = {
      playing: hasData(root(), "playing"),
      selected: selected(),
    };

    fireEvent.click(button("Autoplay"));
    advance(1100);

    expect({ last: latestEngine().scrolls.at(-1), paused }).toStrictEqual({
      last: { index: 1, jump: true },
      paused: { playing: false, selected: 0 },
    });
  });

  it("follows a controlled playing value", () => {
    useClock();

    const { rerender } = render(
      <Example autoplay={{ delay: 1000, playing: false }} />
    );

    advance(3000);
    const whilePaused = selected();

    rerender(<Example autoplay={{ delay: 1000, playing: true }} />);
    advance(1100);

    expect({ after: selected(), whilePaused }).toStrictEqual({
      after: 1,
      whilePaused: 0,
    });
  });
});
