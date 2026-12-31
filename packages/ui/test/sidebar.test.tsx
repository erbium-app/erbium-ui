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
  SidebarItemRename,
  SidebarList,
  SidebarNav,
  SidebarPanel,
  SidebarRoot,
  SidebarSearch,
  SidebarSearchEmpty,
  SidebarSearchGroup,
  SidebarSearchInput,
  SidebarSearchResults,
  SidebarSection,
  SidebarSectionContent,
  SidebarSectionTrigger,
  SidebarTrigger,
  SidebarView,
  SidebarViews,
} = await import("#components/sidebar");

const { MenuRenameItem } = await import("#components/menu");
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
    expect(button.hasAttribute("disabled")).toBe(false);
  });
});

const renderRenamable = () => {
  const onRename = vi.fn<(name: string) => void>();
  const onOpen = vi.fn<() => void>();

  render(
    <SidebarNav label="Chats">
      <SidebarList>
        <SidebarItem>
          <SidebarItemButton onClick={onOpen}>
            <SidebarItemLabel>Plans</SidebarItemLabel>
          </SidebarItemButton>
          <SidebarItemRename
            value="Plans"
            label="Chat name"
            onRename={onRename}
          />
          <SidebarItemMenu>
            <MenuRenameItem />
          </SidebarItemMenu>
        </SidebarItem>
      </SidebarList>
    </SidebarNav>
  );

  return { onOpen, onRename };
};

const nameField = () => screen.queryByRole("textbox", { name: "Chat name" });

/** Starts a rename from the ⋯ menu or a right-click, and waits for the menu to close. */
const rename = async (from: "menu" | "context menu" = "menu") => {
  if (from === "menu") {
    fireEvent.click(screen.getByRole("button", { name: /More actions/u }));
  } else {
    fireEvent.contextMenu(screen.getByRole("listitem"));
  }

  fireEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));

  await vi.waitFor(() => {
    expect(screen.queryByRole("menu")).toBeNull();
  });

  const input = nameField();

  if (!(input instanceof HTMLInputElement)) {
    throw new TypeError("The row has no field.");
  }

  return input;
};

describe("SidebarItemRename", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(["menu", "context menu"] as const)(
    "keeps focus and selects the name when started from the %s",
    async (from) => {
      renderRenamable();
      const input = await rename(from);

      expect(document.activeElement).toBe(input);
      expect(input.value.slice(input.selectionStart ?? 0)).toBe("Plans");
      expect(input.selectionEnd).toBe(5);
    }
  );

  it("leaves the label in the row and goes beside its button", async () => {
    renderRenamable();
    const label = screen.getByText("Plans");
    const button = screen.getByRole("button", { name: "Plans" });
    const input = await rename();

    expect(button.contains(label)).toBe(true);
    expect(button.contains(input)).toBe(false);
    expect(screen.getByRole("listitem").contains(input)).toBe(true);
  });

  it("renames once on Enter and gives focus back to the row", async () => {
    const { onRename, onOpen } = renderRenamable();
    const input = await rename();
    fireEvent.change(input, { target: { value: "  Summer plans " } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onRename.mock.calls).toStrictEqual([["Summer plans"]]);
    expect(onOpen).not.toHaveBeenCalled();
    expect(nameField()).toBeNull();

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: /More actions/u })
    );
  });

  it("renames when focus leaves, and doesn't take it back", async () => {
    const { onRename } = renderRenamable();
    const row = screen.getByRole("button", { name: "Plans" });
    const input = await rename();
    fireEvent.change(input, { target: { value: "Summer" } });

    act(() => {
      row.focus();
    });

    expect(onRename.mock.calls).toStrictEqual([["Summer"]]);
    expect(document.activeElement).toBe(row);
  });

  it.each([
    ["Escape", "Summer"],
    ["Enter", "   "],
    ["Enter", "Plans"],
  ])("renames nothing on %s with %j", async (key, value) => {
    const onKeyDown = vi.fn<() => void>();
    document.addEventListener("keydown", onKeyDown);
    const { onRename } = renderRenamable();
    const input = await rename();
    onKeyDown.mockClear();
    fireEvent.change(input, { target: { value } });
    fireEvent.keyDown(input, { key });
    document.removeEventListener("keydown", onKeyDown);

    expect(onRename).not.toHaveBeenCalled();
    expect(nameField()).toBeNull();
    // A dialog around the sidebar must not hear Escape.
    expect(onKeyDown).toHaveBeenCalledTimes(key === "Escape" ? 0 : 1);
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

const searchRow = (
  label: string,
  {
    keywords,
    onClick,
  }: { keywords?: readonly string[]; onClick?: () => void } = {}
) => (
  <SidebarItem key={label} keywords={keywords}>
    <SidebarItemButton onClick={onClick}>
      <SidebarItemLabel>{label}</SidebarItemLabel>
    </SidebarItemButton>
  </SidebarItem>
);

const renderSearch = ({
  view = "settings",
  openPassword = vi.fn<() => void>(),
} = {}) => {
  const settings = (value: string) => (
    <SidebarViews value={value}>
      <SidebarView value="app">App</SidebarView>
      <SidebarView value="settings">
        <SidebarSearch>
          <SidebarSearchInput label="Search settings" />
          <SidebarNav label="Settings">
            <SidebarSection>
              <SidebarSectionTrigger>Account</SidebarSectionTrigger>
              <SidebarSectionContent>
                <SidebarList>
                  <SidebarSearchGroup>
                    {searchRow("Profile")}
                    <SidebarSearchResults aria-label="On Profile">
                      {searchRow("Password", { onClick: openPassword })}
                      {searchRow("Email")}
                    </SidebarSearchResults>
                  </SidebarSearchGroup>
                  {searchRow("Résumé", { keywords: ["career", "history"] })}
                </SidebarList>
              </SidebarSectionContent>
            </SidebarSection>
            <SidebarSection defaultOpen={false}>
              <SidebarSectionTrigger>Workspace</SidebarSectionTrigger>
              <SidebarSectionContent>
                <SidebarList>{searchRow("Members")}</SidebarList>
              </SidebarSectionContent>
            </SidebarSection>
            <SidebarSearchEmpty>No settings found</SidebarSearchEmpty>
          </SidebarNav>
        </SidebarSearch>
      </SidebarView>
    </SidebarViews>
  );

  const { rerender } = render(settings(view));

  return {
    show: (next: string) => {
      rerender(settings(next));
    },
  };
};

const searchField = () =>
  screen.getByRole<HTMLInputElement>("searchbox", { name: "Search settings" });

const searchFor = (value: string) => {
  fireEvent.change(searchField(), { target: { value } });
};

/** Presses a key where the focus is, and returns the text of what then holds it. */
const press = (key: string) => {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });

  return document.activeElement?.textContent;
};

/** The rows and sections a reader sees. Queries by role skip hidden ones. */
const shown = () => ({
  rows: screen
    .queryAllByRole("listitem")
    .filter((row) => row.dataset.slot === "sidebar-item")
    .map((row) => row.textContent),
  sections: screen
    .queryAllByRole("group")
    .filter((group) => group.dataset.slot === "sidebar-section")
    .map((group) => group.querySelector("button")?.textContent),
});

const everything = {
  rows: ["Profile", "Résumé"],
  sections: ["Account", "Workspace"],
};

describe("SidebarSearch", () => {
  const { ResizeObserver } = globalThis;

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
    vi.stubGlobal("ResizeObserver", ResizeObserver);
    vi.restoreAllMocks();
  });

  it.each([
    ["a page by its label", "prof", ["Profile"], ["Account"]],
    [
      "what is on a page, under that page",
      "passw",
      ["Profile", "Password"],
      ["Account"],
    ],
    ["a keyword, which it shows", "career", ["Résumé · career"], ["Account"]],
    [
      "every word, in any order",
      "hist resu",
      ["Résumé · history"],
      ["Account"],
    ],
    ["nothing when one word is missing", "resume password", [], []],
    ["a row in a closed section", "MEMB", ["Members"], ["Workspace"]],
  ])("finds %s", (_name, query, rows, sections) => {
    renderSearch();

    expect(shown()).toStrictEqual(everything);

    searchFor(query);

    expect(shown()).toStrictEqual({ rows, sections });
    expect(screen.queryByText("No settings found") === null).toBe(
      rows.length > 0
    );

    searchFor("");

    expect(shown()).toStrictEqual(everything);
  });

  it("marks what matched, and joins what is on a page to the page", async () => {
    const highlights = new Map<string, Set<Range>>();
    vi.stubGlobal("CSS", { highlights });
    vi.stubGlobal("Highlight", Set);
    renderSearch();

    searchFor("pass");
    await Promise.resolve();

    const password = screen.getByRole("button", { name: "Password" });
    const list = screen.getByRole("list", { name: "On Profile" });

    expect(
      [...(highlights.get("search-match") ?? [])].map(String)
    ).toStrictEqual(["Pass"]);
    expect(list.contains(password)).toBe(true);
    // Every row rests at the sidebar's color, so only the highlight tells a match.
    expect(password.closest("li")?.classList).not.toContain(
      "text-sidebar-accent-foreground"
    );
    expect(
      password
        .closest('li:has(> [data-slot="sub-item-connector"])')
        ?.matches('[data-sub-item][data-slot="sidebar-item"]')
    ).toBe(true);

    vi.unstubAllGlobals();
  });

  it("filters without motion, also when a click clears it", async () => {
    const animate = vi.fn<() => EventTarget>(() =>
      Object.assign(new EventTarget(), {
        cancel: vi.fn<() => void>(),
        finish: vi.fn<() => void>(),
      })
    );

    const reports = new Set<() => void>();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(report: () => void) {
          reports.add(report);
        }

        observe = vi.fn<() => void>();
        unobserve = vi.fn<() => void>();
        disconnect = vi.fn<() => void>();
      }
    );
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function rect(this: Element) {
        return this.closest("[hidden]")
          ? new DOMRect()
          : new DOMRect(40, 200, 100, this.querySelectorAll("li").length * 32);
      }
    );
    Object.assign(Element.prototype, { animate });

    const layOut = () => {
      for (const report of reports) {
        report();
      }
    };

    renderSearch();
    layOut();
    // No key was pressed, as when pasting from a menu.
    searchFor("email");
    await Promise.resolve();
    layOut();

    const clear = screen.getByRole("button", { name: "Clear search" });
    fireEvent.pointerDown(clear);
    fireEvent.click(clear);
    await Promise.resolve();

    expect(shown()).toStrictEqual(everything);
    expect(animate).not.toHaveBeenCalled();
  });

  it("clears from its button and from Escape, without closing what is around it", () => {
    const closeDialog = vi.fn<() => void>();
    document.addEventListener("keydown", closeDialog);
    renderSearch();

    searchFor("email");
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect(searchField().value).toBe("");
    expect(document.activeElement).toBe(searchField());

    searchFor("email");
    fireEvent.keyDown(searchField(), { key: "Escape" });

    expect(searchField().value).toBe("");
    expect(closeDialog).not.toHaveBeenCalled();

    fireEvent.keyDown(searchField(), { key: "Escape" });

    expect(closeDialog).toHaveBeenCalledOnce();

    document.removeEventListener("keydown", closeDialog);
  });

  it("opens the first match on Enter, not the page it is on", () => {
    const openPassword = vi.fn<() => void>();
    renderSearch({ openPassword });

    fireEvent.keyDown(searchField(), { key: "Enter" });

    expect(openPassword).not.toHaveBeenCalled();

    searchFor("password");
    fireEvent.keyDown(searchField(), { isComposing: true, key: "Enter" });

    expect(openPassword).not.toHaveBeenCalled();

    fireEvent.keyDown(searchField(), { key: "Enter" });

    expect(openPassword).toHaveBeenCalledOnce();
  });

  it("moves between the field and the rows that show with the arrow keys", () => {
    renderSearch();
    searchFor("password");

    searchField().focus();

    expect(press("ArrowDown")).toBe("Profile");
    expect(press("ArrowDown")).toBe("Password");
    expect(press("ArrowDown")).toBe("Password");
    expect(press("ArrowUp")).toBe("Profile");

    press("ArrowUp");

    expect(document.activeElement).toBe(searchField());
  });

  it("starts over once its view hides", () => {
    const { show } = renderSearch();
    searchFor("password");
    show("app");
    show("settings");

    expect(searchField().value).toBe("");
    expect(shown()).toStrictEqual(everything);
  });
});
