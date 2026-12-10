import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

// jsdom has neither media queries, which the sidebar's links read as they load, nor animations,
// which the scroll area waits for.
vi.hoisted(() => {
  Object.assign(Element.prototype, { getAnimations: () => [] });

  window.matchMedia = (media) => {
    const query = new EventTarget();

    return Object.assign(query, {
      media,
      matches: false,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
    });
  };
});

const { SidebarNav } = await import("../src/components/sidebar");

const viewportHeight = 400;
const rowHeight = 32;
const scrollPadding = 40;
const contentHeight = 1000;

/**
 * Renders a nav whose current row sits `offset` pixels down its content, scrolled to `from`,
 * and returns where revealing the row leaves the scroller. jsdom has no layout, so the test
 * supplies the boxes.
 */
const reveal = ({ from, offset }: { from: number; offset: number }) => {
  vi.useFakeTimers();
  let scrollTop = from;

  vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(
    () => scrollTop
  );

  vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation(
    (next: number) => {
      scrollTop = Math.min(Math.max(next, 0), contentHeight - viewportHeight);
    }
  );

  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function rect(this: Element) {
      return this.getAttribute("aria-current") === "page"
        ? new DOMRect(0, offset - scrollTop, 200, rowHeight)
        : new DOMRect(0, 0, 200, viewportHeight);
    }
  );

  const { container } = render(
    <SidebarNav label="Main">
      <a href="#row" aria-current="page">
        Row
      </a>
    </SidebarNav>
  );

  // Stands in for the nav's scroll padding class, before the frame that reveals the row.
  const viewport = container.querySelector<HTMLElement>(
    "[data-slot=sidebar-nav-viewport]"
  );

  viewport?.style.setProperty("scroll-padding-top", `${scrollPadding}px`);
  viewport?.style.setProperty("scroll-padding-bottom", `${scrollPadding}px`);

  vi.advanceTimersToNextFrame();

  return scrollTop;
};

describe("SidebarNav", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each([
    ["scrolls to the very top for the first row", 300, 8, 0],
    ["stops below the top fade", 300, 200, 200 - scrollPadding],
    [
      "stops above the bottom fade",
      0,
      500,
      500 + rowHeight + scrollPadding - viewportHeight,
    ],
    ["leaves a clear row alone", 100, 250, 100],
  ])("%s", (_name, from, offset, expected) => {
    expect(reveal({ from, offset })).toBe(expected);
  });
});
