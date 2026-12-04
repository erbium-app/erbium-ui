import { act, render, screen } from "@testing-library/react";
import * as React from "react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vite-plus/test";

import { Truncate } from "./index";

// jsdom has no layout. Each element reads its overflow from `data-scroll-width`, against a box
// 100px wide.
const BOX_WIDTH = 100;

class ResizeObserverStub implements ResizeObserver {
  static readonly instances = new Set<ResizeObserverStub>();

  readonly #onResize: ResizeObserverCallback;
  readonly #targets = new Set<Element>();

  constructor(onResize: ResizeObserverCallback) {
    this.#onResize = onResize;
    ResizeObserverStub.instances.add(this);
  }

  disconnect() {
    this.#targets.clear();
    ResizeObserverStub.instances.delete(this);
  }

  get observed() {
    return this.#targets.size;
  }

  observe(target: Element) {
    this.#targets.add(target);
  }

  unobserve(target: Element) {
    this.#targets.delete(target);
  }

  resize() {
    const entries = [...this.#targets].map((target): ResizeObserverEntry => ({
      borderBoxSize: [],
      contentBoxSize: [],
      contentRect: DOMRectReadOnly.fromRect(),
      devicePixelContentBoxSize: [],
      target,
    }));

    this.#onResize(entries, this);
  }
}

const resize = () => {
  act(() => {
    for (const observer of ResizeObserverStub.instances) {
      observer.resize();
    }
  });
};

const stubLayout = () => {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
    BOX_WIDTH
  );
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(
    function scrollWidth(this: Element) {
      return this instanceof HTMLElement
        ? Number(this.dataset.scrollWidth ?? BOX_WIDTH)
        : BOX_WIDTH;
    }
  );
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
};

describe("Truncate.Root", () => {
  beforeAll(stubLayout);

  afterAll(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("is not truncated while the text fits", () => {
    render(<Truncate.Root data-testid="text">Inbox</Truncate.Root>);

    expect(screen.getByTestId("text").dataset.truncated).toBeUndefined();
  });

  it("marks text that runs past its box", () => {
    render(
      <Truncate.Root data-testid="text" data-scroll-width={160}>
        Quarterly planning notes
      </Truncate.Root>
    );

    expect(screen.getByTestId("text").dataset.truncated).toBe("");
  });

  it("measures again when the box resizes, and reports each change", () => {
    const onTruncatedChange = vi.fn<(truncated: boolean) => void>();

    render(
      <Truncate.Root data-testid="text" onTruncatedChange={onTruncatedChange}>
        Quarterly planning notes
      </Truncate.Root>
    );

    const text = screen.getByTestId("text");
    text.dataset.scrollWidth = "160";
    resize();

    expect(text.dataset.truncated).toBe("");

    text.dataset.scrollWidth = "90";
    resize();

    expect(text.dataset.truncated).toBeUndefined();
    expect(onTruncatedChange.mock.calls).toStrictEqual([[true], [false]]);
  });

  it("measures again when the text changes", () => {
    const { rerender } = render(
      <Truncate.Root data-testid="text">Inbox</Truncate.Root>
    );

    const text = screen.getByTestId("text");
    text.dataset.scrollWidth = "160";

    rerender(
      <Truncate.Root data-testid="text">Quarterly planning notes</Truncate.Root>
    );

    expect(text.dataset.truncated).toBe("");
  });

  it("renders the given element, passes its ref and derives classes from state", () => {
    const ref = React.createRef<HTMLParagraphElement>();

    render(
      <Truncate.Root
        data-testid="text"
        data-scroll-width={160}
        ref={ref}
        render={<p />}
        className={(state) => (state.truncated ? "faded" : "plain")}
      >
        Quarterly planning notes
      </Truncate.Root>
    );

    const paragraph = screen.getByTestId("text");

    expect([paragraph.tagName, ref.current, paragraph.className]).toStrictEqual(
      ["P", paragraph, "faded"]
    );
  });

  it("stops observing when it unmounts", () => {
    const { unmount } = render(
      <Truncate.Root data-testid="text">Inbox</Truncate.Root>
    );

    unmount();

    expect(
      [...ResizeObserverStub.instances].map((observer) => observer.observed)
    ).toStrictEqual([0]);
  });
});
