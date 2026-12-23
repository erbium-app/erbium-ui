import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import {
  MessageScroller,
  useMessageScroller,
  useMessageScrollerState,
  useMessageScrollerVisibility,
} from "./index";
import type { MessageScrollerRootProps } from "./index";

/*
 * jsdom has no layout. Rows stack top to bottom with the heights below, in a 400px viewport,
 * followed by the room the scroller reserves. Writing `scrollTop` clamps it and sends a scroll
 * event at once, as a browser does before the next frame.
 */
const VIEW = 400;
const heights = new Map<string, number>();
const tops = new WeakMap<HTMLElement, number>();
const observers = new Set<{ notify: () => void }>();

const isViewport = (element: Element) =>
  element.getAttribute("role") === "region";

const viewportOf = (element: Element) =>
  element.closest<HTMLElement>("[role=region]");

const rowsOf = (viewport: HTMLElement) => [
  ...viewport.querySelectorAll<HTMLElement>("[data-message-scroller-item]"),
];

const spacerHeight = (viewport: HTMLElement) => {
  const spacer = viewport.querySelector<HTMLElement>(
    "[data-message-scroller-spacer]"
  );

  return spacer === null || spacer.hidden !== false
    ? 0
    : Number(spacer.style.height.replace("px", ""));
};

const contentHeight = (viewport: HTMLElement) =>
  rowsOf(viewport).reduce(
    (sum, row) => sum + (heights.get(row.dataset.messageId ?? "") ?? 0),
    0
  );

const offsetOf = (row: HTMLElement, viewport: HTMLElement) => {
  let offset = 0;

  for (const other of rowsOf(viewport)) {
    if (other === row) {
      return offset;
    }

    offset += heights.get(other.dataset.messageId ?? "") ?? 0;
  }

  return offset;
};

const rect = (top: number, height: number) =>
  DOMRect.fromRect({ height, width: 600, x: 0, y: top });

/** Glides arrive at once: the fake has no frames. */
const scrollTo = function scrollTo(
  this: HTMLElement,
  options?: ScrollToOptions
) {
  if (options?.top !== undefined) {
    this.scrollTop = options.top;
  }
};

/** Every observer hears every resize: tests call `resize()`. */
class ResizeObserverStub implements ResizeObserver {
  readonly #onResize: ResizeObserverCallback;
  readonly #targets = new Set<Element>();

  constructor(onResize: ResizeObserverCallback) {
    this.#onResize = onResize;
    observers.add(this);
  }

  disconnect() {
    this.#targets.clear();
    observers.delete(this);
  }

  observe(target: Element) {
    this.#targets.add(target);
  }

  unobserve(target: Element) {
    this.#targets.delete(target);
  }

  notify() {
    this.#onResize([], this);
  }
}

/** Lays out the fake geometry on the element prototypes. */
const installLayout = () => {
  const scrollHeight = {
    configurable: true,
    get(this: HTMLElement) {
      return isViewport(this) ? contentHeight(this) + spacerHeight(this) : 0;
    },
  };

  const clientHeight = {
    configurable: true,
    get(this: HTMLElement) {
      return isViewport(this) ? VIEW : 0;
    },
  };

  const scrollTop = {
    configurable: true,
    get(this: HTMLElement) {
      return tops.get(this) ?? 0;
    },
    set(this: HTMLElement, value: number) {
      const max = Math.max(0, this.scrollHeight - this.clientHeight);
      const next = Math.min(Math.max(value, 0), max);

      if (next === (tops.get(this) ?? 0)) {
        return;
      }

      tops.set(this, next);
      this.dispatchEvent(new Event("scroll"));
    },
  };

  Object.defineProperties(HTMLElement.prototype, {
    clientHeight,
    scrollHeight,
    scrollTop,
  });

  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function boundingRect(this: HTMLElement) {
      if (isViewport(this)) {
        return rect(0, VIEW);
      }

      const row = this.closest<HTMLElement>("[data-message-scroller-item]");
      const viewport = viewportOf(this);

      if (row === null || viewport === null) {
        return rect(0, 0);
      }

      return rect(
        offsetOf(row, viewport) - viewport.scrollTop,
        heights.get(row.dataset.messageId ?? "") ?? 0
      );
    }
  );

  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: scrollTo,
  });

  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
};

/**
 * Content changed size. As in a browser, a position past the new end is clamped first, with its
 * scroll event, and the resize observers hear about it after.
 */
const resize = () => {
  act(() => {
    for (const element of document.querySelectorAll<HTMLElement>(
      "[role=region]"
    )) {
      const max = Math.max(0, element.scrollHeight - element.clientHeight);

      if (element.scrollTop > max) {
        element.scrollTop = max;
      }
    }

    for (const observer of observers) {
      observer.notify();
    }
  });
};

const viewport = () => screen.getByRole("region");

const following = () => Object.hasOwn(viewport().dataset, "following");

/** The reader scrolls by `delta`, after the wheel that moved it. */
const wheel = (delta: number) => {
  act(() => {
    fireEvent.wheel(viewport(), { deltaY: delta });
    viewport().scrollTop += delta;
  });
};

const distance = () =>
  viewport().scrollHeight -
  VIEW -
  spacerHeight(viewport()) -
  viewport().scrollTop;

interface Turn {
  id: string;
  prompt: number;
  reply: number;
}

const turns = (
  count: number,
  size?: { prompt: number; reply: number }
): Turn[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `t${String(index)}`,
    prompt: size?.prompt ?? 80,
    reply: size?.reply ?? 400,
  }));

const Transcript = ({
  items,
  children,
  ...props
}: MessageScrollerRootProps & {
  items: Turn[];
  children?: React.ReactNode;
}) => {
  for (const turn of items) {
    heights.set(`${turn.id}-prompt`, turn.prompt);
    heights.set(`${turn.id}-reply`, turn.reply);
  }

  return (
    <MessageScroller.Root {...props}>
      <MessageScroller.Viewport>
        <MessageScroller.Content>
          {items.map((turn) => (
            <React.Fragment key={turn.id}>
              <MessageScroller.Item
                messageId={`${turn.id}-prompt`}
                scrollAnchor
              >
                <span>Prompt {turn.id}</span>
              </MessageScroller.Item>
              <MessageScroller.Item messageId={`${turn.id}-reply`}>
                <span>Reply {turn.id}</span>
              </MessageScroller.Item>
            </React.Fragment>
          ))}
        </MessageScroller.Content>
      </MessageScroller.Viewport>
      {children}
    </MessageScroller.Root>
  );
};

/** Renders, then lets the queued opening placement run. */
const mount = async (element: React.ReactElement) => {
  const view = render(element);

  await act(async () => {
    await Promise.resolve();
  });

  return view;
};

/** Re-renders, then lets queued registrations settle. */
const update = async (
  view: ReturnType<typeof render>,
  element: React.ReactElement
) => {
  view.rerender(element);

  await act(async () => {
    await Promise.resolve();
  });
};

/** Queues a jump to a row that is not rendered yet. */
const Jump = () => {
  const { scrollToMessage } = useMessageScroller();

  return (
    <button
      type="button"
      onClick={() => {
        scrollToMessage("t9-prompt");
      }}
    >
      Later
    </button>
  );
};

/** A widget that handles every key itself, as a menu or listbox does. */
const claimKeys = (element: HTMLElement) => {
  element.addEventListener("keydown", (event) => {
    event.preventDefault();
  });
};

/** Keeps the last prompt in place, as a disclosure about to open would. */
const Keep = () => {
  const { keep } = useMessageScroller();

  return (
    <button
      type="button"
      onClick={() => {
        keep(screen.getByText("Prompt t2"));
      }}
    >
      Open
    </button>
  );
};

const Controls = () => {
  const scroller = useMessageScroller();
  const state = useMessageScrollerState();
  const { currentAnchorId } = useMessageScrollerVisibility();

  return (
    <>
      <output
        data-anchor={currentAnchorId ?? ""}
        data-end={String(state.end)}
        data-following={String(state.following)}
        data-start={String(state.start)}
        data-testid="state"
      />
      <button
        type="button"
        onClick={() => {
          scroller.scrollToMessage("t1-prompt");
        }}
      >
        Jump
      </button>
      <MessageScroller.Button>End</MessageScroller.Button>
    </>
  );
};

const state = () =>
  Object.fromEntries(Object.entries(screen.getByTestId("state").dataset));

describe("message scroller", () => {
  beforeEach(() => {
    heights.clear();
    installLayout();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    observers.clear();
  });

  describe("opening position", () => {
    it("opens at the end and follows with autoScroll", async () => {
      await mount(<Transcript autoScroll items={turns(4)} />);

      expect(distance()).toBe(0);
      expect(following()).toBeTruthy();
      expect(screen.getByRole("log").getAttribute("aria-relevant")).toBe(
        "additions"
      );
    });

    it("opens at the start", async () => {
      await mount(
        <Transcript defaultScrollPosition="start" items={turns(4)} />
      );

      expect(viewport().scrollTop).toBe(0);
      expect(following()).toBeFalsy();
    });

    it("opens a tall last turn at its prompt, with the turn above peeking", async () => {
      await mount(
        <Transcript
          defaultScrollPosition="last-anchor"
          items={turns(3, { prompt: 80, reply: 900 })}
        />
      );

      // The last prompt starts at 2 × 980; 64px of the reply above shows.
      expect(viewport().scrollTop).toBe(1960 - 64);
    });

    it("marks the scroller pending until it is placed", async () => {
      const view = render(<Transcript items={turns(2)} />);

      expect(
        view.container.firstElementChild instanceof HTMLElement &&
          view.container.firstElementChild.dataset.pendingScroll !== undefined
      ).toBeTruthy();

      await act(async () => {
        await Promise.resolve();
      });

      expect(
        view.container.firstElementChild instanceof HTMLElement &&
          view.container.firstElementChild.dataset.pendingScroll !== undefined
      ).toBeFalsy();
    });
  });

  describe("following", () => {
    it("keeps following when a widget in a row handles the key", async () => {
      await mount(
        <Transcript autoScroll items={turns(3)}>
          <span />
        </Transcript>
      );

      const reply = screen.getByText("Reply t2");
      claimKeys(reply);
      fireEvent.keyDown(reply, { key: "ArrowUp" });

      expect(following()).toBeTruthy();
    });

    it("works under StrictMode", async () => {
      await mount(
        <React.StrictMode>
          <Transcript autoScroll items={turns(3)} />
        </React.StrictMode>
      );

      heights.set("t2-reply", 900);
      resize();

      expect(following()).toBeTruthy();
      expect(distance()).toBe(0);
    });

    it("keeps to the end as a reply grows", async () => {
      await mount(<Transcript autoScroll items={turns(3)} />);

      heights.set("t2-reply", 900);
      resize();

      expect(distance()).toBe(0);
    });

    it("keeps following on a downward wheel or End press at the end", async () => {
      await mount(<Transcript autoScroll items={turns(3)} />);

      wheel(40);
      fireEvent.keyDown(viewport(), { key: "End" });
      heights.set("t2-reply", 900);
      resize();

      expect(following()).toBeTruthy();
      expect(distance()).toBe(0);
    });

    it("lets go when the reader scrolls up", async () => {
      const onFollowingChange = vi.fn<(following: boolean) => void>();

      await mount(
        <Transcript
          autoScroll
          items={turns(3)}
          onFollowingChange={onFollowingChange}
        />
      );

      wheel(-200);
      heights.set("t2-reply", 900);
      resize();

      expect(following()).toBeFalsy();
      expect(onFollowingChange).toHaveBeenLastCalledWith(false);
      expect(distance()).toBe(700);
    });

    it("lets go on an upward key, but not while typing in a field", async () => {
      await mount(
        <Transcript autoScroll items={turns(3)}>
          <input aria-label="Draft" />
        </Transcript>
      );

      fireEvent.keyDown(viewport(), { key: "PageUp" });

      expect(following()).toBeFalsy();
    });

    it("follows again from within the end zone", async () => {
      await mount(<Transcript autoScroll items={turns(3)} />);

      wheel(-300);

      expect(following()).toBeFalsy();

      wheel(240);

      expect(following()).toBeTruthy();
      expect(distance()).toBe(0);
    });

    it("keeps following when the browser clamps a shrinking transcript", async () => {
      const onFollowingChange = vi.fn<(following: boolean) => void>();

      await mount(
        <Transcript
          autoScroll
          items={turns(3)}
          onFollowingChange={onFollowingChange}
        />
      );
      onFollowingChange.mockClear();

      heights.set("t2-reply", 300);
      resize();

      expect(onFollowingChange).not.toHaveBeenCalled();
      expect(following()).toBeTruthy();
      expect(distance()).toBe(0);
    });

    it("holds the view while a press is down, and catches up on release", async () => {
      await mount(<Transcript autoScroll items={turns(3)} />);

      const top = viewport().scrollTop;

      fireEvent.pointerDown(screen.getByText("Reply t2"));
      heights.set("t2-reply", 900);
      resize();

      expect(viewport().scrollTop).toBe(top);

      act(() => {
        fireEvent.pointerUp(document);
      });

      expect(distance()).toBe(0);
    });

    it("stops at a selection made while following", async () => {
      await mount(<Transcript autoScroll items={turns(3)} />);

      const reply = screen.getByText("Reply t2");

      fireEvent.pointerDown(reply);
      window.getSelection()?.selectAllChildren(reply);
      act(() => {
        fireEvent.pointerUp(document);
      });

      heights.set("t2-reply", 900);
      resize();

      expect(following()).toBeFalsy();

      window.getSelection()?.removeAllRanges();
    });
  });

  describe("anchoring a new turn", () => {
    it("anchors the first prompt of a chat that opened empty", async () => {
      const view = await mount(<Transcript autoScroll items={[]} />);

      await update(
        view,
        <Transcript autoScroll items={[{ id: "t0", prompt: 80, reply: 40 }]} />
      );

      expect(viewport().dataset.anchored).toBeDefined();
    });

    it("opens another conversation afresh when every row is replaced", async () => {
      const onFollowingChange = vi.fn<(following: boolean) => void>();

      const view = await mount(
        <Transcript
          autoScroll
          defaultScrollPosition="start"
          items={turns(4)}
          onFollowingChange={onFollowingChange}
        />
      );

      const other = turns(4).map((turn) => ({ ...turn, id: `b-${turn.id}` }));
      await update(
        view,
        <Transcript autoScroll defaultScrollPosition="start" items={other} />
      );

      // Opened at its start, not anchored at its last prompt as a new turn would be.
      expect(viewport().dataset.anchored).toBeUndefined();
      expect(viewport().scrollTop).toBe(0);
    });

    it("holds a new prompt near the top while its reply is short", async () => {
      const items = turns(2);
      const view = await mount(<Transcript autoScroll items={items} />);

      const next = [...items, { id: "t2", prompt: 80, reply: 40 }];
      await update(view, <Transcript autoScroll items={next} />);

      // The new prompt sits 64px below the top, with room reserved under the short reply.
      expect(Object.hasOwn(viewport().dataset, "anchored")).toBeTruthy();
      expect(viewport().scrollTop).toBe(960 - 64);
      expect(spacerHeight(viewport())).toBeGreaterThan(0);
    });

    it("hands an anchored turn over to following once its reply fills the view", async () => {
      const items = turns(2);
      const view = await mount(<Transcript autoScroll items={items} />);

      await update(
        view,
        <Transcript
          autoScroll
          items={[...items, { id: "t2", prompt: 80, reply: 40 }]}
        />
      );
      heights.set("t2-reply", 1000);
      resize();

      expect(spacerHeight(viewport())).toBe(0);
      expect(following()).toBeTruthy();
      expect(distance()).toBe(0);
    });

    it("anchors a turn only once, not when it remounts", async () => {
      const items = turns(2);
      const view = await mount(<Transcript autoScroll items={items} />);

      wheel(-300);
      await update(view, <Transcript autoScroll items={items.slice(0, 1)} />);
      await update(view, <Transcript autoScroll items={items} />);

      expect(Object.hasOwn(viewport().dataset, "anchored")).toBeFalsy();
    });
  });

  describe("reading", () => {
    it("keeps the row on screen in place when content above grows", async () => {
      await mount(<Transcript items={turns(4)} />);

      wheel(-1000);
      const top = viewport().scrollTop;

      heights.set("t0-reply", 700);
      resize();

      expect(viewport().scrollTop).toBe(top + 300);
    });

    it("keeps the row on screen in place when older turns are prepended", async () => {
      const items = turns(3);
      const view = await mount(<Transcript items={items} />);

      wheel(-500);
      const top = viewport().scrollTop;

      await update(
        view,
        <Transcript
          items={[{ id: "older", prompt: 80, reply: 400 }, ...items]}
        />
      );
      resize();

      expect(viewport().scrollTop).toBe(top + 480);
    });

    it("keeps an element in place through a change the app announces", async () => {
      await mount(
        <Transcript autoScroll items={turns(3)}>
          <Keep />
        </Transcript>
      );

      const prompt = screen.getByText("Prompt t2");
      const before = prompt.getBoundingClientRect().top;

      fireEvent.click(screen.getByText("Open"));
      // The reply above the kept prompt opens, and the reply below it grows.
      heights.set("t1-reply", 800);
      heights.set("t2-reply", 900);
      resize();

      expect(following()).toBeFalsy();
      expect(prompt.getBoundingClientRect().top).toBe(before);
    });
  });

  describe("disclosures", () => {
    it("keeps a disclosure's trigger in place as it opens while following", async () => {
      await mount(<Transcript autoScroll items={turns(3)} />);

      const trigger = screen.getByText("Reply t2");
      trigger.setAttribute("aria-expanded", "false");
      const before = trigger.getBoundingClientRect().top;

      fireEvent.click(trigger);
      heights.set("t2-reply", 900);
      resize();

      expect(following()).toBeFalsy();
      expect(trigger.getBoundingClientRect().top).toBe(before);
    });
  });

  describe("restoring", () => {
    it("holds a restored position while rows settle, until the reader scrolls", async () => {
      await mount(
        <Transcript autoScroll items={turns(4)} restoreScrollTop={500} />
      );

      expect(viewport().scrollTop).toBe(500);
      expect(following()).toBeFalsy();

      heights.set("t3-reply", 900);
      resize();

      expect(viewport().scrollTop).toBe(500);
    });

    it("follows from a restored position at the end", async () => {
      await mount(
        <Transcript
          autoScroll
          items={turns(4)}
          restoreScrollTop={1920 - VIEW}
        />
      );

      expect(following()).toBeTruthy();
    });

    it("applies a position that arrives after mount", async () => {
      const items = turns(4);
      const view = await mount(<Transcript autoScroll items={items} />);

      await update(
        view,
        <Transcript autoScroll items={items} restoreScrollTop={300} />
      );

      expect(viewport().scrollTop).toBe(300);
    });
  });

  describe("commands and state", () => {
    it("drops a queued jump once the reader scrolls", async () => {
      const items = turns(4);

      const view = await mount(
        <Transcript items={items}>
          <Jump />
        </Transcript>
      );

      fireEvent.click(screen.getByText("Later"));
      wheel(-300);
      const top = viewport().scrollTop;

      await update(
        view,
        <Transcript items={[{ id: "t9", prompt: 80, reply: 40 }, ...items]}>
          <Jump />
        </Transcript>
      );

      // Prepending keeps the reader's row in place; the stale jump does not run.
      expect(viewport().scrollTop).toBe(top + 120);
    });

    it("jumps to a row and reports the turn in view", async () => {
      await mount(
        <Transcript autoScroll items={turns(4)}>
          <Controls />
        </Transcript>
      );

      fireEvent.click(screen.getByText("Jump"));

      expect(viewport().scrollTop).toBe(480);
      expect(state()).toStrictEqual({
        anchor: "t1-prompt",
        end: "true",
        following: "false",
        start: "true",
        testid: "state",
      });
    });

    it("shows the end button only away from the end, and follows from it", async () => {
      await mount(
        <Transcript autoScroll items={turns(4)}>
          <Controls />
        </Transcript>
      );

      const end = screen.getByText("End");

      expect(end.dataset.active).toBe("false");
      expect(end.hasAttribute("inert")).toBeTruthy();

      wheel(-500);

      expect(end.dataset.active).toBe("true");

      fireEvent.click(end);

      expect(following()).toBeTruthy();
      expect(distance()).toBe(0);
    });
  });
});
