import { fireEvent, render } from "@testing-library/react";
import type { ReactNode } from "react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
} from "#components/input-group";
import {
  animateHeight,
  animateItems,
  animateLayout,
} from "#lib/animate-layout";

/*
 * jsdom does no layout, so elements take their height from `data-height` and a parent adds up its
 * children. The animations themselves are recorded, not played.
 */
const heightOf = (element: Element): number =>
  element instanceof HTMLElement && element.dataset.height !== undefined
    ? Number(element.dataset.height)
    : [...element.children].reduce((sum, child) => sum + heightOf(child), 0);

const createAnimation = () =>
  Object.assign(new EventTarget(), {
    cancel: vi.fn<() => void>(),
    finish: vi.fn<() => void>(),
  });

const animate =
  vi.fn<
    (
      keyframes: Keyframe[],
      timing?: KeyframeAnimationOptions
    ) => ReturnType<typeof createAnimation>
  >();

const observers = new Set<() => void>();

/** The browser reporting sizes, as it does after layout. */
const layOut = () => {
  for (const report of observers) {
    report();
  }
};

/** Mutations are delivered in a microtask. */
const delivered = async () => {
  await Promise.resolve();
};

/** How far each change held the element's end back, and how many clipped it. */
const eased = () => {
  const starts = animate.mock.calls.map(([frames]) => frames[0] ?? {});

  return {
    clips: starts.filter(({ clipPath }) => clipPath !== undefined).length,
    margins: starts.flatMap(({ marginBlockEnd }) => marginBlockEnd ?? []),
  };
};

/** The keyframes of each child fading in. As in a browser, a lone keyframe is the end by default. */
const entrances = () =>
  animate.mock.calls
    .map(([frames]) => frames)
    .filter(
      ([first, ...rest]) =>
        first?.opacity === 0 &&
        (first.offset ?? (rest.length === 0 ? 1 : 0)) === 0
    );

/** When each animation starts, how long it takes and its curve. */
const timings = () =>
  animate.mock.calls.map(([, timing]) => [
    timing?.delay ?? 0,
    timing?.duration,
    timing?.easing,
  ]);

const tabStrip = (names: string[]) => (
  <div ref={animateLayout({ items: "collapse" })}>
    {names.map((name) => (
      <div key={name} data-height="20">
        {name}
      </div>
    ))}
  </div>
);

const mount = (children: ReactNode) => {
  render(
    <div id="field" ref={animateHeight}>
      {children}
    </div>
  );
  layOut();
};

const find = (selector: string) => {
  const element = document.querySelector<HTMLElement>(selector);

  if (!element) {
    throw new Error(`Missing ${selector}`);
  }

  return element;
};

const setHeight = (selector: string, height: number) => {
  find(selector).dataset.height = String(height);
};

const addError = () => {
  const error = document.createElement("p");
  error.dataset.height = "20";
  find("#field").append(error);
};

/** Lays `#bar` out as a row of 32px children with one physical edge kept at 200px. */
const placeInRow = (kept: "left" | "right", direction: "ltr" | "rtl") => {
  let margin = 0;

  animate.mockImplementation(([frame]) => {
    margin = Number(String(frame?.marginInlineStart ?? 0).replace("px", ""));

    return Object.assign(createAnimation(), {
      cancel: vi.fn<() => void>(() => {
        margin = 0;
      }),
    });
  });

  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function rect(this: Element) {
      const bar = find("#bar");
      const width = bar.children.length * 32;
      const startsAtKept = (kept === "left") === (direction === "ltr");
      const pushed = startsAtKept ? margin : 0;

      const left =
        (kept === "left" ? 200 : 200 - width) +
        (direction === "ltr" ? pushed : -pushed);

      if (this === bar) {
        return new DOMRect(left, 0, width, 32);
      }

      const index = [...bar.children].indexOf(this);

      const fromLeft =
        direction === "ltr" ? index : bar.children.length - 1 - index;

      return new DOMRect(left + fromLeft * 32, 0, 32, 32);
    }
  );
};

const textarea = <textarea id="control" data-height="64" />;

const editor = (
  <div
    id="control"
    contentEditable
    suppressContentEditableWarning
    data-height="64"
  />
);

const composer = (
  <InputGroup>
    <div id="attachments" data-height="0" />
    {editor}
    <InputGroupAddon align="block-end" data-height="40">
      <InputGroupButton>Send</InputGroupButton>
    </InputGroupAddon>
  </InputGroup>
);

/** Adds a row at the list's end. */
const addRow = async (height: number) => {
  const row = document.createElement("div");
  row.dataset.height = String(height);
  find("#list").append(row);
  await delivered();
};

/** Adds a row right after a key or a press, and returns the keyframes of each that entered. */
const addRowAfter = async (
  key: KeyboardEventInit | undefined,
  ref = animateItems
) => {
  render(
    <>
      <input />
      <div id="list" ref={ref}>
        <div data-height="32" />
      </div>
    </>
  );
  layOut();

  if (key) {
    fireEvent.keyDown(find("input"), key);
  } else {
    fireEvent.pointerDown(find("input"));
  }

  const row = document.createElement("div");
  row.dataset.height = "32";
  find("#list").prepend(row);
  await delivered();

  return entrances();
};

describe("layout animation", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        readonly report: () => void;

        constructor(report: () => void) {
          this.report = report;
        }

        observe() {
          observers.add(this.report);
        }

        unobserve = vi.fn<() => void>();

        disconnect() {
          observers.delete(this.report);
        }
      }
    );

    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function rect(this: Element) {
        return new DOMRect(0, 0, 100, heightOf(this));
      }
    );

    animate.mockReturnValue(createAnimation());
    Object.assign(Element.prototype, { animate });
  });

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, "animate");
    observers.clear();
    animate.mockReset();
    vi.restoreAllMocks();
  });

  it("eases and reveals what appears around a control", async () => {
    mount(composer);
    addError();
    await delivered();

    expect(eased()).toStrictEqual({ clips: 1, margins: ["-20px"] });
  });

  it("ignores the scale its surface was drawn at when measured", async () => {
    let scale = 0.95;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
      function rect(this: Element) {
        return new DOMRect(0, 0, 100 * scale, heightOf(this) * scale);
      }
    );
    render(<div id="field" data-height="60" ref={animateHeight} />);
    Object.defineProperties(find("#field"), {
      offsetHeight: { get: () => 60 },
      offsetWidth: { get: () => 100 },
    });
    // As a dialog zooming in: measured small, and nothing reports the zoom ending.
    layOut();
    scale = 1;
    find("#field").toggleAttribute("data-touched", true);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it.each([
    ["a textarea", textarea],
    ["an editor", editor],
    ["a composer", composer],
  ])("lets %s grow and shrink at once", async (_name, control) => {
    mount(control);

    setHeight("#control", 88);
    await delivered();
    setHeight("#control", 112);
    await delivered();
    setHeight("#control", 64);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("never clips a composer's toolbar, whatever grows in its frame", async () => {
    mount(composer);
    setHeight("#attachments", 56);
    await delivered();
    setHeight("#control", 88);
    find("button").toggleAttribute("disabled", true);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("eases only the error when the control grows with it", async () => {
    mount(composer);
    setHeight("#control", 88);
    addError();
    await delivered();

    expect(eased()).toStrictEqual({ clips: 1, margins: ["-20px"] });
  });

  it("holds no space for growth the layout absorbed", async () => {
    mount(textarea);
    setHeight("#field", 100);
    layOut();
    await delivered();
    animate.mockClear();
    setHeight("#control", 88);
    await delivered();

    expect(animate).not.toHaveBeenCalled();
  });

  it("eases a change that shows a control", async () => {
    mount(
      <>
        <p data-height="20" />
        <textarea id="control" data-height="0" />
      </>
    );
    setHeight("#control", 64);
    await delivered();

    expect(eased()).toStrictEqual({ clips: 1, margins: ["-64px"] });
  });

  describe("of rows", () => {
    const popItems = animateLayout({ items: "pop" });

    it.each([
      ["a click", undefined],
      ["Enter, as when sending a prompt", { key: "Enter" }],
    ])("enter after %s, to their own opacity", async (_name, key) => {
      await expect(addRowAfter(key)).resolves.toStrictEqual([
        [{ offset: 0, opacity: 0, scale: "0.98" }],
      ]);
    });

    it.each([
      ["typing, as when filtering", { key: "a" }],
      ["a space in a field", { key: " " }],
      ["a held key", { key: "Enter", repeat: true }],
    ])("land at once after %s", async (_name, key) => {
      await expect(addRowAfter(key)).resolves.toStrictEqual([]);
    });

    it("never show past the room the list has made", async () => {
      await addRowAfter(undefined);

      // One animation, so no frame can draw the row without its room.
      expect(
        animate.mock.calls
          .map(([frames]) => frames)
          .filter(([start]) => start?.marginBlockEnd !== undefined)
      ).toStrictEqual([
        [
          {
            clipPath: "inset(-100vmax -100vmax 28px -100vmax)",
            marginBlockEnd: "-32px",
            marginInlineEnd: "0px",
          },
          {
            clipPath: "inset(-100vmax -100vmax -4px -100vmax)",
            marginBlockEnd: "0px",
            marginInlineEnd: "0px",
          },
        ],
      ]);
    });

    it("stay put when measured while their surface was drawn scaled", async () => {
      let scale = 0.95;
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function rect(this: Element) {
          const row = [...find("#list").children].indexOf(this);

          return new DOMRect(
            0,
            Math.max(0, row) * 32 * scale,
            100 * scale,
            heightOf(this) * scale
          );
        }
      );
      render(
        <div id="list" ref={animateItems}>
          <div data-height="32" />
          <div data-height="32" />
        </div>
      );
      Object.defineProperties(find("#list"), {
        offsetHeight: { get: () => heightOf(find("#list")) },
        offsetWidth: { get: () => 100 },
      });
      layOut();
      scale = 1;
      fireEvent.pointerDown(document);
      await addRow(32);

      expect(
        animate.mock.calls.filter(([[start]]) => start?.translate !== undefined)
      ).toStrictEqual([]);
      // The list grows by the new row alone.
      expect(eased().margins).toStrictEqual(["-32px"]);
    });

    it.each([
      ["shrinks", 40, "-60px", "60px"],
      ["grows", 180, "80px", "-80px"],
    ])(
      "swap in step, within an edge that %s with them",
      async (_name, height, bottom, margin) => {
        const swap = animateLayout({ items: "swap" });

        const panel = (key: string, size: number) => (
          <div ref={swap}>
            <div key={key} data-height={size} />
          </div>
        );

        const { container, rerender } = render(panel("old", 100));
        layOut();
        // A key such as Escape can answer a request.
        fireEvent.keyDown(container, { key: "Escape" });
        rerender(panel("new", height));
        await delivered();

        const [size] = animate.mock.calls.map(([frames]) => frames[0]);

        expect(size).toStrictEqual({
          clipPath: `inset(-100vmax -100vmax ${bottom} -100vmax)`,
          marginBlockEnd: margin,
          marginInlineEnd: "0px",
        });
        expect(entrances()).toStrictEqual([
          [{ offset: 0, opacity: 0, scale: "1" }],
        ]);
        // The size, what leaves and what enters.
        expect(timings()).toStrictEqual(
          Array.from({ length: 3 }, () => [
            0,
            240,
            "cubic-bezier(0.32, 0.72, 0, 1)",
          ])
        );
      }
    );

    // A search field takes the rest of a row, so the filters after it grow towards it.
    it.each([
      [
        "end",
        "ltr",
        "right",
        "marginInlineStart",
        "inset(-100vmax -100vmax -100vmax 28px)",
        0,
      ],
      ["start", "ltr", "left", "marginInlineEnd", undefined, 1],
      [
        "end",
        "rtl",
        "left",
        "marginInlineStart",
        "inset(-100vmax 28px -100vmax -100vmax)",
        0,
      ],
      ["start", "rtl", "right", "marginInlineEnd", undefined, 1],
    ] as const)(
      "hold a new width at the edge that moves, in a row kept at its %s in %s",
      async (_name, direction, kept, side, clip, slides) => {
        placeInRow(kept, direction);
        const pop = animateLayout({ items: "pop" });

        const bar = (names: string[]) => (
          <div id="bar" ref={pop} dir={direction}>
            {names.map((name) => (
              <i key={name} />
            ))}
          </div>
        );

        const { rerender } = render(bar(["tag"]));
        layOut();
        fireEvent.pointerDown(document);
        rerender(bar(["level", "tag"]));
        await delivered();

        const played = animate.mock.calls
          .filter(([, timing]) => timing?.duration !== 1000)
          .map(([frames]) => frames[0] ?? {});

        expect(played[0]?.[side]).toBe("-32px");
        expect(
          played.filter(({ translate }) => translate !== undefined)
        ).toHaveLength(slides);

        expect(played[0]?.clipPath).toBe(clip);
      }
    );

    it.each([
      ["crosses over where another left", ["type", "tag"], ["level", "tag"], 0],
      ["shows as the start makes room", ["tag"], ["level", "tag"], 0],
      ["waits for a neighbour to move", ["tag"], ["tag", "level"], 120],
    ])("a child %s", async (_name, from, to, delay) => {
      placeInRow("right", "ltr");
      const pop = animateLayout({ items: "pop" });

      const bar = (names: string[]) => (
        <div id="bar" ref={pop}>
          {names.map((name) => (
            <i key={name} />
          ))}
        </div>
      );

      const { rerender } = render(bar(from));
      layOut();
      fireEvent.pointerDown(document);
      rerender(bar(to));
      await delivered();

      const entered = animate.mock.calls.filter(
        ([frames]) => frames.length === 1
      );

      expect(
        entered.map(([, timing]) => [timing?.delay, timing?.duration])
      ).toStrictEqual([[delay, 120]]);
    });

    it("start from where a change cut short landed", async () => {
      await addRowAfter(undefined);
      fireEvent.keyDown(find("input"), { key: "a" });
      await addRow(100);
      animate.mockClear();

      fireEvent.pointerDown(find("input"));
      await addRow(20);

      expect(eased().margins).toStrictEqual(["-20px"]);
    });

    it("fold away a removed tab, keeping to the curve of the ones closing in", async () => {
      const { rerender } = render(tabStrip(["a", "b"]));
      layOut();
      fireEvent.pointerDown(document);
      rerender(tabStrip(["b"]));
      await delivered();

      const folds = animate.mock.calls.filter(
        ([frames]) => frames.at(-1)?.width === "0px"
      );

      expect(folds).toHaveLength(1);
    });

    it("show an added tab at once, since it is already the selected one", async () => {
      const { rerender } = render(tabStrip(["a"]));
      layOut();
      fireEvent.pointerDown(document);
      animate.mockClear();
      rerender(tabStrip(["a", "b"]));
      await delivered();

      expect(
        animate.mock.calls.filter(([frames]) => frames[0]?.opacity === 0)
      ).toHaveLength(0);
    });

    it("land at once when Enter adds a popped item", async () => {
      await expect(
        addRowAfter({ key: "Enter" }, popItems)
      ).resolves.toStrictEqual([]);
    });
  });
});
