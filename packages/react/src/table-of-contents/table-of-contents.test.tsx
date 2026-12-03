import {
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  TableOfContents as Toc,
  getActiveHeading,
  useTableOfContents,
  useTableOfContentsHeadings,
} from "./index";

const HeadingState = ({ label }: { label: string }) => {
  const { activeId, items } = useTableOfContents();
  const title = items.find(({ id }) => id === activeId)?.title;

  return <output aria-label={label}>{title}</output>;
};

describe("TableOfContents", () => {
  it("renders a named navigation landmark and an active fragment link on the server", () => {
    const html = renderToString(
      <Toc.Root
        activeId="Setup & usage"
        items={[{ id: "Setup & usage", title: "Setup" }]}
      >
        <Toc.Nav>
          <Toc.Title>On this page</Toc.Title>
          <Toc.List>
            <Toc.Item depth={2}>
              <Toc.Link targetId="Setup & usage">Setup</Toc.Link>
            </Toc.Item>
          </Toc.List>
        </Toc.Nav>
      </Toc.Root>
    );

    const content = new DOMParser().parseFromString(html, "text/html");
    const titleId = content.querySelector("h2")?.id;

    expect(titleId).toBeTruthy();
    expect(content.querySelector("nav")?.getAttribute("aria-labelledby")).toBe(
      titleId
    );
    expect(content.querySelector("li")?.dataset.depth).toBe("2");
    expect(content.querySelector("a")?.getAttribute("href")).toBe(
      "#Setup%20%26%20usage"
    );
    expect(content.querySelector("a")?.getAttribute("aria-current")).toBe(
      "location"
    );
  });

  it("shares updated heading entries and active state with sibling views", () => {
    const first = { id: "intro", title: "Introduction" };
    const next = { id: "setup", title: "Setup" };

    const views = (
      <>
        <HeadingState label="Inline view" />
        <HeadingState label="Compact view" />
      </>
    );

    const { rerender } = render(
      <Toc.Root activeId={first.id} items={[first]}>
        {views}
      </Toc.Root>
    );

    expect(screen.getByLabelText("Inline view").textContent).toBe(
      "Introduction"
    );
    expect(screen.getByLabelText("Compact view").textContent).toBe(
      "Introduction"
    );

    rerender(
      <Toc.Root activeId={next.id} items={[first, next]}>
        {views}
      </Toc.Root>
    );

    expect(screen.getByLabelText("Inline view").textContent).toBe("Setup");
    expect(screen.getByLabelText("Compact view").textContent).toBe("Setup");
  });

  it("composes with a custom anchor and defers a same-document jump until the overlay closes", () => {
    const deferNavigation = vi.fn<(follow: () => void) => void>();
    const onNavigate = vi.fn<() => void>();
    const scrollTo = vi.fn<() => void>();
    const viewport = document.createElement("div");
    viewport.scrollTo = scrollTo;

    render(
      <Toc.Root
        items={[]}
        activeId="setup"
        onNavigate={onNavigate}
        scrollRoot={viewport}
      >
        <h2 id="setup">Setup heading</h2>
        <Toc.Link
          targetId="setup"
          href={`${window.location.pathname}${window.location.search}#setup`}
          deferNavigation={deferNavigation}
          render={({ children, ...props }) => (
            <a {...props} data-custom-link="">
              {children}
            </a>
          )}
        >
          Setup
        </Toc.Link>
      </Toc.Root>
    );

    const link = screen.getByRole("link", { name: "Setup" });

    expect(link.getAttribute("aria-current")).toBe("location");
    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledOnce();
    expect(scrollTo).not.toHaveBeenCalled();

    const follow = deferNavigation.mock.calls[0]?.[0];
    const previousUrl = window.location.href;
    follow?.();

    expect(scrollTo).toHaveBeenCalledOnce();
    expect(window.location.hash).toBe("#setup");
    window.history.replaceState(window.history.state, "", previousUrl);
  });

  it("lets custom links handle a different document and modified clicks", () => {
    const onNavigate = vi.fn<() => void>();
    const ownNavigation = vi.fn<(prevented: boolean) => void>();

    render(
      <Toc.Root items={[]} activeId={null} onNavigate={onNavigate}>
        <Toc.Link
          targetId="setup"
          render={({ children, ...props }) => (
            <a
              {...props}
              href="/other#setup"
              onClick={(event) => {
                props.onClick?.(event);
                ownNavigation(event.defaultPrevented);
                event.preventDefault();
              }}
            >
              {children}
            </a>
          )}
        >
          Other document
        </Toc.Link>
        <Toc.Link targetId="setup">This document</Toc.Link>
      </Toc.Root>
    );

    fireEvent.click(screen.getByRole("link", { name: "Other document" }));
    fireEvent.click(screen.getByRole("link", { name: "This document" }), {
      metaKey: true,
    });

    expect(ownNavigation).toHaveBeenCalledWith(false);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("preserves the current section between headings and selects the last at the scroll end", () => {
    const headings = [
      { id: "first", offset: -200 },
      { id: "second", offset: -100 },
      { id: "last", offset: 80 },
    ];

    expect(getActiveHeading(headings)).toBe("second");
    expect(getActiveHeading(headings, true)).toBe("last");
    expect(getActiveHeading(headings, true, 60)).toBe("second");
    expect(getActiveHeading([])).toBeNull();
  });

  it("keeps a streamed heading ID stable when the renderer replaces its node", async () => {
    const root = document.createElement("div");
    const initial = document.createElement("h2");
    initial.textContent = "Install";
    root.append(initial);

    const { result } = renderHook(() =>
      useTableOfContentsHeadings(root, "response")
    );

    expect(result.current).toStrictEqual([
      { depth: 2, id: "response-heading-1", title: "Install" },
    ]);

    const replacement = document.createElement("h2");
    replacement.textContent = "Installation and setup";

    const requirements = document.createElement("h3");
    requirements.id = "existing";
    requirements.textContent = "Requirements";
    root.replaceChildren(replacement, requirements);

    await waitFor(() => {
      expect(result.current).toStrictEqual([
        { depth: 2, id: "response-heading-1", title: "Installation and setup" },
        { depth: 3, id: "existing", title: "Requirements" },
      ]);
    });

    expect(root.querySelector("h2")?.id).toBe("response-heading-1");
  });
});
