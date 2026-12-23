import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { useRef } from "react";
import { renderToString } from "react-dom/server";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import {
  TableOfContents as Toc,
  useEntriesSource,
  useHeadingsSource,
  useTableOfContents,
  useTableOfContentsItem,
  useTableOfContentsOverlay,
} from "./index";
import type {
  EntriesSourceOptions,
  TableOfContentsEntry,
  TableOfContentsLinkProps,
  TableOfContentsRootProps,
  TableOfContentsSource,
} from "./index";

const intro = { id: "intro", title: "Introduction" };
const setup = { id: "setup", title: "Setup" };

interface ContentsProps extends Omit<TableOfContentsRootProps, "source"> {
  entries: readonly TableOfContentsEntry[];
  link?: TableOfContentsLinkProps;
  options?: EntriesSourceOptions;
}

const Contents = ({
  children,
  entries,
  link,
  options,
  ...props
}: ContentsProps) => (
  <Toc.Root {...props} source={useEntriesSource(entries, options)}>
    {children}
    <Toc.Nav>
      <Toc.Title>On this page</Toc.Title>
      <Toc.List>
        {(entry) => (
          <Toc.Item key={entry.id} entry={entry}>
            <Toc.Link {...link} />
          </Toc.Item>
        )}
      </Toc.List>
    </Toc.Nav>
  </Toc.Root>
);

const currentLink = () =>
  screen
    .getAllByRole("link")
    .find((link) => link.getAttribute("aria-current") === "location")
    ?.textContent;

/** Gives an element a box at `top`, since jsdom has no layout. */
const placeAt = (element: HTMLElement, top: number) => {
  element.getBoundingClientRect = () => new DOMRect(0, top, 100, 20);
  Object.defineProperty(element, "getClientRects", {
    configurable: true,
    value: () => ({ length: 1 }),
  });
};

const nextFrame = async () => {
  await act(async () => {
    // oxlint-disable-next-line promise/avoid-new -- a frame has no promise form.
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
  });
};

const Current = () => {
  const { activeId, entries } = useTableOfContents();

  return <output>{entries.find(({ id }) => id === activeId)?.title}</output>;
};

const Level = () => {
  const { active, entry, level } = useTableOfContentsItem();

  return `${entry.title} ${level} ${String(active)}`;
};

const Article = ({ html }: { html: string }) => {
  const content = useRef<HTMLDivElement>(null);
  const source = useHeadingsSource(content);

  return (
    <Toc.Root source={source}>
      {/* oxlint-disable-next-line react/no-danger -- stands in for a Markdown renderer that replaces its nodes. */}
      <div ref={content} dangerouslySetInnerHTML={{ __html: html }} />
      <Toc.List>
        {(entry) => (
          <Toc.Item key={entry.id} entry={entry}>
            <Toc.Link title={entry.description} />
          </Toc.Item>
        )}
      </Toc.List>
    </Toc.Root>
  );
};

describe("TableOfContents", () => {
  beforeEach(() => {
    // jsdom has no element scrolling.
    // oxlint-disable-next-line vitest/prefer-spy-on -- there is no method to spy on.
    Element.prototype.scrollTo = vi.fn<() => void>();
  });

  afterEach(() => {
    window.history.replaceState(null, "", window.location.pathname);
  });

  it("renders known entries, their levels and the active link on the server", () => {
    const html = renderToString(
      <Contents
        activeId="Setup & usage"
        entries={[
          { depth: 2, id: "intro", title: "Introduction" },
          { depth: 4, id: "Setup & usage", title: "Setup" },
        ]}
      />
    );

    const content = new DOMParser().parseFromString(html, "text/html");
    const titleId = content.querySelector("h2")?.id;
    const [, item] = content.querySelectorAll("li");
    const link = item?.querySelector("a");

    expect(content.querySelector("nav")?.getAttribute("aria-labelledby")).toBe(
      titleId ?? "a title"
    );
    expect(item?.dataset.level).toBe("1");
    expect(link?.textContent).toBe("Setup");
    expect(link?.getAttribute("href")).toBe("#Setup%20%26%20usage");
    expect(link?.getAttribute("aria-current")).toBe("location");
  });

  it("shares updated entries and the active one with every view in the root", () => {
    const { rerender } = render(
      <Contents activeId="intro" entries={[intro]}>
        <Current />
      </Contents>
    );

    expect(screen.getByRole("status").textContent).toBe("Introduction");

    rerender(
      <Contents activeId="setup" entries={[intro, setup]}>
        <Current />
      </Contents>
    );

    expect(screen.getByRole("status").textContent).toBe("Setup");
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("lets custom content read its item", () => {
    render(
      <Contents
        activeId="intro"
        entries={[intro]}
        link={{ children: <Level /> }}
      />
    );

    expect(screen.getByRole("link").textContent).toBe("Introduction 0 true");
  });

  it("goes to an entry, focuses it and writes its fragment", () => {
    render(
      <Contents entries={[intro, setup]}>
        <h2 id="setup">Setup heading</h2>
      </Contents>
    );

    fireEvent.click(screen.getByRole("link", { name: "Setup" }));

    expect(document.activeElement?.id).toBe("setup");
    expect(document.activeElement?.hasAttribute("tabindex")).toBeFalsy();
    expect(window.location.hash).toBe("#setup");
    expect(currentLink()).toBe("Setup");
  });

  it("leaves the URL alone without history", () => {
    render(
      <Contents entries={[setup]} options={{ history: "none" }}>
        <h2 id="setup">Setup heading</h2>
      </Contents>
    );

    fireEvent.click(screen.getByRole("link", { name: "Setup" }));

    expect(document.activeElement?.id).toBe("setup");
    expect(window.location.hash).toBe("");
  });

  it("lets onNavigate take over a jump", () => {
    const onNavigate = vi.fn<
      NonNullable<TableOfContentsLinkProps["onNavigate"]>
    >((_id, details) => {
      details.cancel();
    });

    render(
      <Contents entries={[setup]} link={{ onNavigate }}>
        <h2 id="setup">Setup heading</h2>
      </Contents>
    );

    fireEvent.click(screen.getByRole("link", { name: "Setup" }));

    expect(onNavigate).toHaveBeenCalledOnce();
    expect(onNavigate.mock.calls[0]?.[0]).toBe("setup");
    expect(document.activeElement?.id).not.toBe("setup");
    expect(window.location.hash).toBe("");
  });

  it("leaves links to other documents and modified clicks to the browser", () => {
    const onNavigate = vi.fn<() => void>();

    const { rerender } = render(
      <Contents entries={[setup]} link={{ href: "/other#setup", onNavigate }} />
    );

    const prevented: boolean[] = [];

    const record = (event: MouseEvent) => {
      prevented.push(event.defaultPrevented);
      event.preventDefault();
    };

    window.addEventListener("click", record);
    fireEvent.click(screen.getByRole("link"));
    rerender(<Contents entries={[setup]} link={{ onNavigate }} />);
    fireEvent.click(screen.getByRole("link"), { metaKey: true });
    window.removeEventListener("click", record);

    expect(prevented).toStrictEqual([false, false]);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("goes to an entry from a button through any source", () => {
    const navigate = vi.fn<TableOfContentsSource["navigate"]>();
    const entries = [setup];

    const source: TableOfContentsSource = {
      navigate,
      getElement: () => null,
      getSnapshot: () => entries,
      subscribe: () => () => {},
    };

    render(
      <Toc.Root source={source}>
        <Toc.Item entry={setup}>
          <Toc.Trigger />
        </Toc.Item>
      </Toc.Root>
    );

    fireEvent.click(screen.getByRole("button", { name: "Setup" }), {
      detail: 1,
    });

    expect(navigate).toHaveBeenCalledWith("setup", { instant: false });
  });

  it("keeps a chosen entry active until the reader scrolls", async () => {
    render(
      <Contents entries={[intro, setup]}>
        <h2 id="intro">Introduction heading</h2>
        <h2 id="setup">Setup heading</h2>
      </Contents>
    );

    placeAt(screen.getByRole("heading", { name: "Introduction heading" }), 0);
    placeAt(screen.getByRole("heading", { name: "Setup heading" }), 400);
    fireEvent.click(screen.getByRole("link", { name: "Setup" }));

    // The jump's own scrolling, which cannot bring the section to the top.
    fireEvent.scroll(document);
    await nextFrame();

    expect(currentLink()).toBe("Setup");

    fireEvent.wheel(document);
    fireEvent.scroll(document);
    await waitFor(() => {
      expect(currentLink()).toBe("Introduction");
    });
  });

  it("follows the element that scrolls the entries", async () => {
    render(
      <Contents entries={[intro, setup]}>
        <div data-testid="viewport">
          <h2 id="intro">Introduction heading</h2>
          <h2 id="setup">Setup heading</h2>
        </div>
      </Contents>
    );

    const viewport = screen.getByTestId("viewport");
    viewport.style.overflowY = "auto";
    Object.defineProperty(viewport, "scrollHeight", { value: 1000 });
    Object.defineProperty(viewport, "clientHeight", { value: 200 });
    viewport.getBoundingClientRect = () => new DOMRect(0, 300, 100, 200);

    placeAt(screen.getByRole("heading", { name: "Introduction heading" }), 300);
    placeAt(screen.getByRole("heading", { name: "Setup heading" }), 450);
    fireEvent.scroll(viewport);
    await waitFor(() => {
      expect(currentLink()).toBe("Introduction");
    });

    placeAt(screen.getByRole("heading", { name: "Setup heading" }), 300);
    fireEvent.scroll(viewport);
    await waitFor(() => {
      expect(currentLink()).toBe("Setup");
    });
  });

  it("closes an overlay before it jumps", async () => {
    const Overlay = () => {
      const { onNavigate, popupProps, rootProps } = useTableOfContentsOverlay();

      return (
        <>
          <button
            onClick={() => {
              rootProps.onOpenChange(true);
            }}
            type="button"
          >
            Open
          </button>
          <button
            onClick={() => {
              rootProps.onOpenChangeComplete(false);
            }}
            type="button"
          >
            Finish closing
          </button>
          <output>{rootProps.open ? "open" : "closed"}</output>
          <Toc.Item entry={setup}>
            <Toc.Trigger
              onNavigate={(id, details) => {
                onNavigate(id, details);

                // Focus must not return to the trigger while a jump waits.
                expect(popupProps.finalFocus()).toBeFalsy();
              }}
            />
          </Toc.Item>
        </>
      );
    };

    render(
      <Contents entries={[setup]}>
        <h2 id="setup">Setup heading</h2>
        <Overlay />
      </Contents>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.click(screen.getByRole("button", { name: "Setup" }));

    expect(screen.getByRole("status").textContent).toBe("closed");
    expect(window.location.hash).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Finish closing" }));
    await waitFor(() => {
      expect(window.location.hash).toBe("#setup");
    });
  });
});

describe(useEntriesSource, () => {
  it("keeps its source while the entries are equal", () => {
    const { rerender, result } = renderHook(
      ({ title }) => useEntriesSource([{ id: "setup", title }]),
      { initialProps: { title: "Setup" } }
    );

    const first = result.current;
    rerender({ title: "Setup" });

    expect(result.current).toBe(first);

    rerender({ title: "Installation" });

    expect(result.current).not.toBe(first);
    expect(result.current.getSnapshot()[0]?.title).toBe("Installation");
  });
});

describe(useHeadingsSource, () => {
  it("follows a streamed reply and keeps a heading's ID when its node is replaced", async () => {
    const { rerender } = render(<Article html="<h2>Install</h2>" />);
    const href = screen.getByRole("link").getAttribute("href");

    expect(screen.getByRole("link").textContent).toBe("Install");

    rerender(
      <Article html="<h2>Installation and setup</h2><p>Add the package.</p><h3 id='existing'>Requirements</h3>" />
    );

    await waitFor(() => {
      expect(screen.getAllByRole("link")).toHaveLength(2);
    });

    const [installation, requirements] = screen.getAllByRole("link");

    expect(installation?.textContent).toBe("Installation and setup");
    expect(installation?.getAttribute("href")).toBe(href);
    expect(installation?.title).toBe("Add the package.");
    expect(requirements?.getAttribute("href")).toBe("#existing");
  });
});
