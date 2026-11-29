import { renderHook, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import { TableOfContents as Toc, getActiveHeading, useTableOfContentsHeadings } from "./index";

describe("TableOfContents", () => {
  it("renders a named navigation landmark and an active fragment link on the server", () => {
    const html = renderToString(
      <Toc.Root activeId="Setup & usage" items={[{ id: "Setup & usage", title: "Setup" }]}>
        <Toc.Nav>
          <Toc.Title>On this page</Toc.Title>
          <Toc.List>
            <Toc.Item depth={2}>
              <Toc.Link targetId="Setup & usage">Setup</Toc.Link>
            </Toc.Item>
          </Toc.List>
        </Toc.Nav>
      </Toc.Root>,
    );

    const content = new DOMParser().parseFromString(html, "text/html");
    const titleId = content.querySelector("h2")?.id;

    expect(titleId).toBeTruthy();
    expect(content.querySelector("nav")?.getAttribute("aria-labelledby")).toBe(titleId);
    expect(content.querySelector("li")?.dataset.depth).toBe("2");
    expect(content.querySelector("a")?.getAttribute("href")).toBe("#Setup%20%26%20usage");
    expect(content.querySelector("a")?.getAttribute("aria-current")).toBe("location");
  });

  it("preserves the current section between headings and selects the last at the scroll end", () => {
    const headings = [
      { id: "first", offset: -200 },
      { id: "second", offset: -100 },
      { id: "last", offset: 80 },
    ];

    expect(getActiveHeading(headings)).toBe("second");
    expect(getActiveHeading(headings, true)).toBe("last");
    expect(getActiveHeading([])).toBeNull();
  });

  it("keeps a streamed heading ID stable when the renderer replaces its node", async () => {
    const root = document.createElement("div");
    const initial = document.createElement("h2");
    initial.textContent = "Install";
    root.append(initial);

    const { result } = renderHook(() => useTableOfContentsHeadings(root, "response"));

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
