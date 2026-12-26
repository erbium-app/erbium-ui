import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

// jsdom has neither media queries, which the sidebar's links read as they load, nor animations,
// which the scroll area waits for. `breakpoint` stands in for the sidebar's mobile one.
const breakpoint = vi.hoisted(() => {
  Object.assign(Element.prototype, { getAnimations: () => [] });

  const queries = new Set<EventTarget>();
  let isMobile = false;

  window.matchMedia = (media) => {
    const query = Object.assign(new EventTarget(), {
      media,
      matches: false,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
    });

    Object.defineProperty(query, "matches", {
      get: () => isMobile && media === "(width < 48rem)",
    });

    queries.add(query);

    return query;
  };

  return {
    resize: (to: "mobile" | "desktop") => {
      isMobile = to === "mobile";

      for (const query of queries) {
        query.dispatchEvent(new Event("change"));
      }
    },
  };
});

const {
  SidebarInset,
  SidebarItem,
  SidebarItemButton,
  SidebarItemLabel,
  SidebarItemMenu,
  SidebarItemPreview,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarTrigger,
} = await import("#components/sidebar");

const { TooltipProvider } = await import("#components/tooltip");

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

const chatRow = (starting: boolean) => (
  <SidebarNav label="Chats">
    <SidebarList>
      <SidebarItem value="chat">
        <SidebarItemButton disabled={starting}>
          <SidebarItemLabel>Chat</SidebarItemLabel>
        </SidebarItemButton>
        <SidebarItemPreview>Preview</SidebarItemPreview>
        <SidebarItemMenu disabled={starting}>Actions</SidebarItemMenu>
      </SidebarItem>
    </SidebarList>
  </SidebarNav>
);

describe("SidebarItem", () => {
  it("keeps its elements as a row becomes ready to open", () => {
    const { rerender } = render(chatRow(true));
    const item = screen.getByRole("listitem");
    const button = screen.getByRole("button", { name: "Chat" });

    rerender(chatRow(false));

    expect(screen.getByRole("listitem")).toBe(item);
    expect(screen.getByRole("button", { name: "Chat" })).toBe(button);
    expect(button.hasAttribute("disabled")).toBeFalsy();
  });
});

const renderFrame = (props: React.ComponentProps<typeof SidebarRoot> = {}) => {
  const { container } = render(
    <TooltipProvider>
      <SidebarRoot {...props}>
        <SidebarPanel variant="inset">Navigation</SidebarPanel>
        <SidebarInset>
          <SidebarTrigger />
        </SidebarInset>
      </SidebarRoot>
    </TooltipProvider>
  );

  return (slot: string) =>
    container.querySelector<HTMLElement | SVGElement>(`[data-slot=${slot}]`);
};

const resize = (to: "mobile" | "desktop") => {
  act(() => {
    breakpoint.resize(to);
  });
};

describe("SidebarRoot", () => {
  afterEach(() => {
    breakpoint.resize("desktop");
  });

  // jsdom runs no transitions, so this reads what each part would transition. Its geometry must
  // not be there: a breakpoint or a new viewport width would then play the open motion.
  it("transitions the open state and never the geometry", () => {
    const part = renderFrame();

    const transitions = ["sidebar-gap", "sidebar-container", "sidebar-inset"]
      .flatMap((slot) => [...(part(slot)?.classList ?? [])])
      .filter((name) => /(?:^|:)transition(?:-|$)/u.test(name))
      .filter((name) => !name.endsWith("transition-none!"));

    expect(new Set(transitions)).toStrictEqual(
      new Set([
        "transition-[--sidebar-reveal]",
        "peer-data-[collapsible=offcanvas]:transition-[--sidebar-reveal,box-shadow]",
      ])
    );
  });

  // The page reads its state from the panel before it. If a breakpoint took that away, a
  // collapsed sidebar would look open on mobile and collapse again on the way back.
  it.each([
    ["expanded", true, ""],
    ["collapsed", false, "offcanvas"],
  ])(
    "keeps the page beside a sidebar that is %s across the breakpoint",
    (state, defaultOpen, collapsible) => {
      const part = renderFrame({ defaultOpen });
      const panel = part("sidebar");

      for (const size of ["mobile", "desktop"] as const) {
        resize(size);

        expect(part("sidebar-container") === null).toBe(size === "mobile");
        expect(part("sidebar")).toBe(panel);
        expect(part("sidebar-inset")?.previousElementSibling).toBe(panel);
        expect(panel?.dataset.state).toBe(state);
        expect(panel?.dataset.collapsible).toBe(collapsible);
      }
    }
  );

  it("slides the trigger's icon on a click and replaces it at the breakpoint", () => {
    const part = renderFrame();
    const icon = part("sidebar-toggle-icon");

    fireEvent.click(screen.getByRole("button", { name: /Toggle Sidebar/u }));

    expect(part("sidebar-toggle-icon")).toBe(icon);
    expect(icon?.dataset.state).toBe("closed");

    resize("mobile");

    expect(part("sidebar-toggle-icon")).not.toBe(icon);
  });
});
