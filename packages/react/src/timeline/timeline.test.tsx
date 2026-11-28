import * as React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { Timeline } from "./index";
import type { TimelineActions } from "./index";

/** A 100px label column before a track of the given length, in a 500px viewport. */
const layOut = (length: number, direction: "ltr" | "rtl" = "ltr") => {
  if (direction === "rtl") {
    const { style } = document.createElement("div");

    style.direction = direction;
    vi.spyOn(window, "getComputedStyle").mockReturnValue(style);
  }

  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(500);

  // jsdom has no element scrolling. A browser stops at the ends of what it scrolls.
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value(this: HTMLElement, { left = 0 }: ScrollToOptions) {
      const end = Math.max(0, length + 100 - 500);

      this.scrollLeft = Math.sign(left) * Math.min(Math.abs(left), end);
    },
  });

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function box(
    this: HTMLElement,
  ) {
    const isTrack = Object.hasOwn(this.dataset, "timelineTrack");
    const scrolled = Math.abs(screen.queryByLabelText("Plan")?.scrollLeft ?? 0);

    if (!isTrack) {
      return new DOMRect(0, 0, 500, 100);
    }

    const left = direction === "rtl" ? 500 - 100 - length + scrolled : 100 - scrolled;

    return new DOMRect(left, 0, length, 100);
  });
};

const chart = (props: Partial<React.ComponentProps<typeof Timeline.Root>> = {}) => (
  <Timeline.Root start={0} end={100} unit={1} unitSize={10} {...props}>
    <Timeline.Viewport aria-label="Plan">
      <Timeline.Track>
        <Timeline.Span start={-10} end={50} data-testid="cut" />
        <Timeline.Span start={50} data-testid="open" />
        <Timeline.Span start={200} end={300} data-testid="outside" />
        <Timeline.Mark time={25} data-testid="mark" />
        <Timeline.Cursor data-testid="cursor">{(time) => time}</Timeline.Cursor>
      </Timeline.Track>
    </Timeline.Viewport>
  </Timeline.Root>
);

describe("timeline", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("places spans and marks as fractions of the range", () => {
    render(chart());

    const cut = screen.getByTestId("cut");
    const open = screen.getByTestId("open");

    expect({
      cut: [cut.style.insetInlineStart, cut.style.width, cut.dataset.clippedStart],
      mark: screen.getByTestId("mark").style.insetInlineStart,
      open: [open.style.insetInlineStart, open.style.width, open.dataset.open],
      outside: screen.queryByTestId("outside"),
    }).toStrictEqual({
      cut: ["0%", "50%", ""],
      mark: "25%",
      open: ["50%", "50%", ""],
      outside: null,
    });
  });

  it("opens at the initial time and keeps the middle of the view through a zoom", () => {
    layOut(1000);

    const view = render(chart({ initialTime: 50 }));
    const region = screen.getByRole("region", { name: "Plan" });

    // Time 50 is 500px along; the middle of the 400px visible track is 200px in.
    expect(region.scrollLeft).toBe(300);

    layOut(2000);
    view.rerender(chart({ initialTime: 50, unitSize: 20 }));

    expect(region.scrollLeft).toBe(800);
  });

  it("returns to the same time after a zoom that fits the whole range", () => {
    layOut(1000);

    const view = render(chart({ initialTime: 50 }));
    const region = screen.getByLabelText("Plan");

    layOut(200);
    view.rerender(chart({ initialTime: 50, unitSize: 2 }));
    fireEvent.scroll(region);
    layOut(1000);
    view.rerender(chart({ initialTime: 50 }));

    expect(region.scrollLeft).toBe(300);
  });

  it("returns to the same time after a zoom that an end of the track cuts short", () => {
    layOut(1000);

    const view = render(chart({ initialTime: 40 }));
    const region = screen.getByLabelText("Plan");

    // Time 40 cannot reach the middle of a track only 20px longer than the view.
    layOut(420);
    view.rerender(chart({ initialTime: 40, unitSize: 4.2 }));
    fireEvent.scroll(region);
    layOut(1000);
    view.rerender(chart({ initialTime: 40 }));

    expect(region.scrollLeft).toBe(200);
  });

  it("scrolls from outside the root", () => {
    layOut(1000);

    const actions = React.createRef<TimelineActions>();

    render(chart({ actionsRef: actions }));
    act(() => actions.current?.scrollToTime(40, { align: "start" }));

    expect(screen.getByLabelText("Plan").scrollLeft).toBe(400);
  });

  it("scrolls the other way in a right-to-left view", () => {
    layOut(1000, "rtl");

    render(chart({ initialAlign: "start", initialTime: 20 }));

    expect(screen.getByLabelText("Plan").scrollLeft).toBe(-200);
  });

  it("follows a mouse over the track and hides over the label column", () => {
    layOut(1000);
    render(chart());

    const region = screen.getByLabelText("Plan");

    const move = (clientX: number) =>
      fireEvent(region, new MouseEvent("pointermove", { bubbles: true, clientX }));

    move(350);

    expect(screen.getByTestId("cursor").textContent).toBe("25");

    move(50);

    expect(screen.queryByTestId("cursor")).toBeNull();
  });

  it("marks calendar or duration ticks", () => {
    render(
      <Timeline.Root start={0} end={4000}>
        <Timeline.Ticks>{(time) => <span data-testid="tick">{time}</span>}</Timeline.Ticks>
      </Timeline.Root>,
    );

    expect(screen.getAllByTestId("tick").map((tick) => tick.textContent)).toStrictEqual([
      "0",
      "1000",
      "2000",
      "3000",
      "4000",
    ]);
  });

  it("requires a root", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<Timeline.Span start={0} />)).toThrow(/Timeline\.Root/u);
  });
});
